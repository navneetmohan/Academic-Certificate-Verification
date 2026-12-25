from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.rate_limit import rate_limiter, get_client_ip
from app.database.database import get_db
from app.models.models import Institution
from app.schemas.schemas import (
    LoginRequest,
    TokenResponse,
    InstitutionResponse,
    ChangePasswordRequest,
)
from app.services.auth_service import (
    verify_password,
    get_password_hash,
    create_access_token,
    get_current_institution,
)
from app.services.activity_service import log_activity

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
def login(
    login_data: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    client_ip = get_client_ip(request)
    rate_limiter.check(f"login:{client_ip}", limit=settings.RATE_LIMIT_AUTH_PER_MINUTE)

    institution = db.query(Institution).filter(Institution.email == login_data.email).first()
    if not institution or not verify_password(login_data.password, institution.hashed_password):
        log_activity(
            db,
            action="AUTH_LOGIN_FAILED",
            status="WARNING",
            actor_email=login_data.email,
            details=f"Failed login attempt from {client_ip}",
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token(data={"sub": institution.email, "id": institution.id})
    response.set_cookie(
        key=settings.COOKIE_NAME,
        value=token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )

    log_activity(
        db,
        action="AUTH_LOGIN",
        status="SUCCESS",
        institution_id=institution.id,
        actor_email=institution.email,
        details="Administrator signed in",
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "institution": institution,
    }


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(key=settings.COOKIE_NAME, path="/")
    return {"message": "Signed out successfully"}


@router.get("/me", response_model=InstitutionResponse)
def get_current_user(current_institution: Institution = Depends(get_current_institution)):
    return current_institution


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_institution: Institution = Depends(get_current_institution),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_institution.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    current_institution.hashed_password = get_password_hash(payload.new_password)
    db.commit()

    log_activity(
        db,
        action="SETTINGS_UPDATED",
        status="SUCCESS",
        institution_id=current_institution.id,
        actor_email=current_institution.email,
        details="Administrator password updated",
    )
    return {"message": "Password updated successfully"}
