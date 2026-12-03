from .schemas import ApplicationRead,ApplicationCreate
from fastapi import APIRouter
from sqlmodel import select

from .enums import ApplicationStatusEnum

from ..database import SessionDep
from ..dependencies import CurrentUserDep
from .models import Application
#`POST /applications` returns `201`. It links the application to the current user,
#  defaults `status` to `applied`, and sets `status_updated_at`.
router = APIRouter(prefix="/applications", tags=["applications"])

@router.post("/", status_code=201, response_model=ApplicationRead)

def create_application(application: ApplicationCreate,session:SessionDep,
                       current_user:CurrentUserDep):
    new_application=Application(
        company_name=application.company_name,
        position=application.position,
        employment_type=application.employment_type,
        work_mode=application.work_mode,
        # Owner comes from the token, never from the request body (SCOPE.md).
        user_id=current_user.id,
        # status defaults to "applied" and status_updated_at to now, both in the model.
        
        status=application.status,
        applied_at=application.applied_at
    )
    session.add(new_application)
    session.commit()
    session.refresh(new_application)
    return new_application



@router.get("/", status_code=200, response_model=list[ApplicationRead])
def get_applications(session:SessionDep,
                     current_user:CurrentUserDep,
                     status: ApplicationStatusEnum | None = None,
                     company: str | None = None):
    # Only this user's applications.
    query = select(Application).where(Application.user_id == current_user.id)

    # Status: exact match (FastAPI returns 422 for values not in the enum).
    #when status
    if status :
        query = query.where(Application.status == status)

    # Company: case-insensitive partial match (SCOPE.md §2).
    #when input is empty string, it will be ignored and return all applications for the user
    if company:
        query = query.where(Application.company_name.ilike(f"%{company.strip()}%"))

    query = query.order_by(Application.status_updated_at.desc(), Application.id.desc())
    return session.exec(query).all()
