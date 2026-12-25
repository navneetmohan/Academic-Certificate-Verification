import os
import json
import logging
from typing import Dict, Any, Optional
from web3 import Web3
from web3.exceptions import ContractLogicError, TransactionNotFound
from app.core.config import settings

logger = logging.getLogger(__name__)

CHAIN_NAMES = {
    1: ("Ethereum Mainnet", False),
    11155111: ("Ethereum Sepolia Testnet", False),
    17000: ("Ethereum Holesky Testnet", False),
    137: ("Polygon Mainnet", False),
    80002: ("Polygon Amoy Testnet", False),
    31337: ("Hardhat Localnet", True),
    1337: ("Local EVM Devnet", True),
}


class BlockchainUnavailableError(RuntimeError):
    """Raised when the Ethereum/Hardhat RPC node cannot be reached."""


class ContractConfigurationError(RuntimeError):
    """Raised when contract address or ABI is missing or invalid."""


class ContractTransactionError(RuntimeError):
    """Raised when a smart contract transaction reverts or fails."""


class BlockchainService:
    def __init__(self):
        self.rpc_url = settings.BLOCKCHAIN_RPC_URL
        self.w3 = Web3(Web3.HTTPProvider(self.rpc_url, request_kwargs={"timeout": 10}))

        self.issuer_private_key = settings.ISSUER_PRIVATE_KEY
        self.issuer_address = settings.DEFAULT_INSTITUTION_WALLET
        if not self.issuer_address and self.issuer_private_key:
            try:
                self.issuer_address = self.w3.eth.account.from_key(self.issuer_private_key).address
            except Exception:
                pass

        self.contract_address = settings.CONTRACT_ADDRESS or None
        self.contract_abi = None
        self.contract = None

        self._load_contract_metadata()

    def _load_contract_metadata(self):
        """Loads contract address and ABI from disk or settings."""
        data_path = os.path.join(os.path.dirname(__file__), "contract_data.json")
        if os.path.exists(data_path):
            try:
                with open(data_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    if not self.contract_address:
                        self.contract_address = data.get("contractAddress")
                    self.contract_abi = data.get("abi")
            except Exception as e:
                logger.warning(f"Could not load contract_data.json: {e}")

        if self.contract_address and self.contract_abi and self.is_connected():
            try:
                checksum_address = Web3.to_checksum_address(self.contract_address)
                code = self.w3.eth.get_code(checksum_address)
                if code and code != b"\x00" and len(code) > 0:
                    self.contract = self.w3.eth.contract(address=checksum_address, abi=self.contract_abi)
                    logger.info(f"Loaded contract at {checksum_address}")
                else:
                    logger.warning(f"No contract bytecode found at {checksum_address}")
                    self.contract = self.w3.eth.contract(address=checksum_address, abi=self.contract_abi)
            except Exception as e:
                logger.warning(f"Failed to initialize contract: {e}")

    def ensure_contract(self):
        """Ensures node is connected and contract is loaded."""
        if not self.is_connected():
            raise BlockchainUnavailableError(
                f"Blockchain RPC node at {self.rpc_url} is unreachable."
            )
        if self.contract is None:
            self._load_contract_metadata()
        if self.contract is None:
            raise ContractConfigurationError(
                "Smart contract is not loaded or not deployed. Deploy AcademicCertificateRegistry first."
            )

    def is_connected(self) -> bool:
        try:
            return bool(self.w3.is_connected())
        except Exception:
            return False

    def get_latest_block_number(self) -> int:
        if not self.is_connected():
            return 0
        try:
            return int(self.w3.eth.block_number)
        except Exception:
            return 0

    def get_chain_info(self) -> Dict[str, Any]:
        if not self.is_connected():
            return {"chain_id": None, "network_name": "Disconnected", "is_local_dev": True}
        try:
            chain_id = int(self.w3.eth.chain_id)
            name, is_local = CHAIN_NAMES.get(chain_id, (f"EVM Chain ({chain_id})", chain_id in (31337, 1337)))
            return {"chain_id": chain_id, "network_name": name, "is_local_dev": is_local}
        except Exception:
            return {"chain_id": None, "network_name": "Unknown Network", "is_local_dev": True}

    def get_network_status(self) -> Dict[str, Any]:
        connected = self.is_connected()
        chain_info = self.get_chain_info()
        latest_block = self.get_latest_block_number() if connected else 0
        if connected and self.contract is None:
            self._load_contract_metadata()

        issuer_auth: Optional[bool] = None
        if connected and self.contract is not None and self.issuer_address:
            try:
                issuer_auth = self.is_authorized_issuer(self.issuer_address)
            except Exception:
                issuer_auth = None

        return {
            "connected": connected,
            "rpc_url": self.rpc_url,
            "network_name": chain_info["network_name"],
            "chain_id": chain_info["chain_id"],
            "is_local_dev": chain_info["is_local_dev"],
            "latest_block": latest_block,
            "contract_address": self.contract_address or "Not Deployed",
            "contract_loaded": self.contract is not None,
            "issuer_wallet": self.issuer_address or "Not Configured",
            "issuer_authorized_onchain": issuer_auth,
            "block_explorer_url": settings.BLOCK_EXPLORER_URL or None,
        }

    def is_authorized_issuer(self, address: str) -> bool:
        self.ensure_contract()
        chk_address = Web3.to_checksum_address(address)
        return bool(self.contract.functions.isAuthorizedIssuer(chk_address).call())

    def _require_signing_key(self):
        if not self.issuer_private_key:
            raise ContractConfigurationError(
                "ISSUER_PRIVATE_KEY is not configured. Cannot sign blockchain transactions."
            )
        return self.w3.eth.account.from_key(self.issuer_private_key)

    def _format_bytes32(self, certificate_hash: str) -> bytes:
        clean = certificate_hash[2:] if certificate_hash.startswith("0x") else certificate_hash
        if len(clean) != 64:
            raise ValueError("Certificate hash must be a 32-byte (64 hex chars) SHA-256 digest.")
        return bytes.fromhex(clean)

    def _send_contract_tx(self, fn_call, default_gas: int) -> Dict[str, Any]:
        account = self._require_signing_key()
        nonce = self.w3.eth.get_transaction_count(account.address, "pending")

        try:
            estimated = fn_call.estimate_gas({"from": account.address})
            gas_limit = int(estimated * 1.2)
        except ContractLogicError as e:
            raise ContractTransactionError(f"Smart contract rejected transaction: {e}") from e
        except Exception:
            gas_limit = default_gas

        tx = fn_call.build_transaction({
            "from": account.address,
            "nonce": nonce,
            "gas": gas_limit,
            "gasPrice": self.w3.eth.gas_price,
        })

        signed_tx = self.w3.eth.account.sign_transaction(tx, private_key=self.issuer_private_key)
        tx_hash = self.w3.eth.send_raw_transaction(signed_tx.raw_transaction)
        receipt = self.w3.eth.wait_for_transaction_receipt(
            tx_hash, timeout=settings.BLOCKCHAIN_TX_TIMEOUT
        )

        if receipt.status != 1:
            raise ContractTransactionError(f"Blockchain transaction reverted. Tx: {tx_hash.hex()}")

        tx_hex = tx_hash.hex()
        if not tx_hex.startswith("0x"):
            tx_hex = f"0x{tx_hex}"

        return {
            "tx_hash": tx_hex,
            "block_number": int(receipt.blockNumber),
            "gas_used": int(receipt.gasUsed),
            "issuer": account.address,
            "to_address": self.contract_address,
        }

    def issue_certificate(self, certificate_id: str, certificate_hash: str) -> Dict[str, Any]:
        """Executes issueCertificate on the smart contract using the authorized issuer key."""
        self.ensure_contract()
        hash_bytes = self._format_bytes32(certificate_hash)
        fn_call = self.contract.functions.issueCertificate(certificate_id, hash_bytes)
        return self._send_contract_tx(fn_call, default_gas=300000)

    def verify_certificate(self, certificate_id: str, certificate_hash: str) -> Dict[str, Any]:
        """Calls verifyCertificate on the smart contract without gas."""
        self.ensure_contract()
        hash_bytes = self._format_bytes32(certificate_hash)
        exists, hash_matches, revoked, issuer, issued_at = self.contract.functions.verifyCertificate(
            certificate_id, hash_bytes
        ).call()

        return {
            "exists": bool(exists),
            "hash_matches": bool(hash_matches),
            "revoked": bool(revoked),
            "issuer": issuer,
            "issued_at": int(issued_at),
        }

    def get_certificate_status(self, certificate_id: str) -> Dict[str, Any]:
        """Calls getCertificateStatus on the smart contract."""
        self.ensure_contract()
        exists, cert_hash_bytes, issuer, issued_at, revoked = self.contract.functions.getCertificateStatus(
            certificate_id
        ).call()

        cert_hash_hex = "0x" + cert_hash_bytes.hex() if exists else None

        return {
            "exists": bool(exists),
            "certificate_hash": cert_hash_hex,
            "issuer": issuer if exists else None,
            "issued_at": int(issued_at) if exists else 0,
            "revoked": bool(revoked) if exists else False,
        }

    def revoke_certificate(self, certificate_id: str) -> Dict[str, Any]:
        """Executes revokeCertificate on the smart contract."""
        self.ensure_contract()
        fn_call = self.contract.functions.revokeCertificate(certificate_id)
        return self._send_contract_tx(fn_call, default_gas=200000)

    def get_transaction_details(self, tx_hash_str: str) -> Dict[str, Any]:
        """Fetches live transaction details and receipt from the blockchain."""
        if not self.is_connected():
            return {"error": "Blockchain node not connected"}

        try:
            tx = self.w3.eth.get_transaction(tx_hash_str)
            receipt = self.w3.eth.get_transaction_receipt(tx_hash_str)
            block = self.w3.eth.get_block(receipt.blockNumber)
            current_block = self.w3.eth.block_number

            return {
                "tx_hash": tx_hash_str,
                "block_number": int(receipt.blockNumber),
                "from_address": tx["from"],
                "to_address": tx["to"],
                "gas_used": int(receipt.gasUsed),
                "status": int(receipt.status),
                "timestamp": int(block.timestamp),
                "confirmations": max(0, int(current_block) - int(receipt.blockNumber) + 1),
            }
        except TransactionNotFound:
            return {"error": "Transaction not found on blockchain"}
        except Exception as e:
            return {"error": str(e)}


blockchain_service = BlockchainService()
