from __future__ import annotations

import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from .security import password_problems


class _Strict(BaseModel):
    # Unknown fields (e.g. a client sending "role": "admin") are rejected, never silently ignored.
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


def _clean_name(v: str) -> str:
    v = re.sub(r"\s+", " ", v).strip()
    if len(v) < 2:
        raise ValueError("Enter your full name.")
    if re.search(r"[<>]", v):
        raise ValueError("Name contains invalid characters.")
    return v


class RegisterRequest(_Strict):
    full_name: str = Field(..., max_length=100)
    email: EmailStr
    password: str = Field(..., max_length=128)
    confirm_password: str = Field(..., max_length=128)
    _name = field_validator("full_name")(_clean_name)

    @model_validator(mode="after")
    def check(self):
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        problems = password_problems(self.password, str(self.email), self.full_name)
        if problems:
            raise ValueError(" ".join(problems))
        return self


class LoginRequest(_Strict):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UpdateProfileRequest(_Strict):
    full_name: str = Field(..., max_length=100)
    _name = field_validator("full_name")(_clean_name)


class ChangePasswordRequest(_Strict):
    current_password: str = Field(..., max_length=128)
    new_password: str = Field(..., max_length=128)
    confirm_password: str = Field(..., max_length=128)


class ForgotPasswordRequest(_Strict):
    email: EmailStr


class ResetPasswordRequest(_Strict):
    token: str = Field(..., min_length=20, max_length=200)
    new_password: str = Field(..., max_length=128)
    confirm_password: str = Field(..., max_length=128)


class RoleUpdate(_Strict):
    role: Literal["student", "instructor", "admin"]


class StatusUpdate(_Strict):
    is_active: bool
