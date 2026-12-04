from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, model_validator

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


class ApplicationUpdate(BaseModel):
    # Every field is optional: PATCH only sends the fields that change.
    model_config = ConfigDict(str_strip_whitespace=True)

    company_name: str | None = Field(default=None, min_length=1, max_length=200)
    position: str | None = Field(default=None, min_length=1, max_length=200)
    employment_type: EmploymentTypeEnum | None = None
    work_mode: WorkModeEnum | None = None
    status: ApplicationStatusEnum | None = None
    applied_at: datetime | None = None

    @model_validator(mode="after")
    def check_fields(self):
        # model_fields_set = the fields the client actually sent ex. {position,status}.
        #  by default valueError inside a validator fastapi convert 422
        if not self.model_fields_set:

            raise ValueError("At least one field must be provided")

       #if one filed exist in the client json but its value is null then raise an error
        for field in ("company_name", "position", "status"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self
