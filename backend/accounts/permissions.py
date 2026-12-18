from rest_framework.permissions import BasePermission


class IsStudent(BasePermission):
    """
    Allows access only to authenticated users with the 'student' role.
    Used to protect student-only endpoints such as profile, job apply, and dashboard.
    """

    message = 'Only student accounts are permitted to access this resource.'

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and getattr(user, 'role', None) == 'student'
        )


class IsAdminUserRole(BasePermission):
    """
    Allows access only to authenticated placement officers (role='admin').
    Separated from Django's is_staff flag so API authorization checks our explicit role field.
    """

    message = 'Only placement admin accounts are permitted to access this resource.'

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and getattr(user, 'role', None) == 'admin'
        )
