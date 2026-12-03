from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from .enums import ApplicationStatusEnum, EmploymentTypeEnum, WorkModeEnum


class ApplicationCreate(BaseModel):
    # Trim spaces before validating, so "   " fails min_length with a 422.
    model_config = ConfigDict(str_strip_whitespace=True)

    company_name: str = Field(min_length=1, max_length=200)
    position: str = Field(min_length=1, max_length=200)
    employment_type: EmploymentTypeEnum | None = None
    work_mode: WorkModeEnum | None = None
    status: ApplicationStatusEnum = ApplicationStatusEnum.APPLIED
    applied_at: datetime | None = None


class ApplicationRead(BaseModel):
    id: int
    company_name: str
    position: str
    employment_type: EmploymentTypeEnum | None
    work_mode: WorkModeEnum | None
    status: ApplicationStatusEnum
    applied_at: datetime | None
    status_updated_at: datetime

    