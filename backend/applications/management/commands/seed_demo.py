from datetime import timedelta

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import StudentProfile, User
from applications.models import Application, InterviewSchedule
from jobs.models import Job
from notifications.models import Notification

SAMPLE_PDF_BYTES = (
    b'%PDF-1.4\n'
    b'1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj\n'
    b'2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj\n'
    b'3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>endobj\n'
    b'xref\n0 4\n0000000000 65535 f \n'
    b'trailer<< /Size 4 /Root 1 0 R >>\nstartxref\n190\n%%EOF\n'
)


class Command(BaseCommand):
    help = 'Seed demo data: 1 admin, 3 students, 12 jobs, applications in all 4 statuses, interviews, and notifications.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--reset',
            action='store_true',
            help='Delete existing demo jobs, applications, interviews, and notifications before seeding.',
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if options.get('reset'):
            InterviewSchedule.objects.all().delete()
            Application.objects.all().delete()
            Notification.objects.all().delete()
            Job.objects.all().delete()
            User.objects.filter(username='rayden').delete()
            self.stdout.write(self.style.WARNING('Cleared existing jobs, applications, interviews, and notifications.'))

        # 1. Placement Admin
        admin_user, admin_created = User.objects.get_or_create(
            username='admin',
            defaults={
                'email': 'admin@jobflow.edu',
                'first_name': 'Placement',
                'last_name': 'Officer',
                'role': User.ROLE_ADMIN,
                'is_staff': True,
                'is_superuser': True,
                'is_active': True,
            },
        )
        if admin_created:
            admin_user.set_password('AdminPass123!')
            admin_user.save()

        # 2. Three Student Accounts + Profiles
        students_spec = [
            {
                'username': 'kusumapriya',
                'email': 'kusumapriya@student.edu',
                'password': 'PriyaPass123!',
                'first_name': 'Palvadi Kanya',
                'last_name': 'Kusuma Priya',
                'profile': {
                    'full_name': 'Palvadi Kanya Kusuma Priya',
                    'phone': '+91 9876543210',
                    'college': 'National Institute of Technology',
                    'department': 'Computer Science',
                    'cgpa': '8.95',
                    'graduation_year': 2026,
                    'skills': 'Python, Django, React, Tailwind CSS, Figma, SQL',
                    'summary': 'Product-minded full-stack developer and UI/UX enthusiast building clean web applications.',
                    'experience': 'Full-Stack Intern at TechNova (May 2025 - Aug 2025): Built Django REST APIs, React dashboards, and automated test suites.',
                    'education': 'B.Tech in Computer Science & Engineering (2022 - 2026)',
                },
                'attach_resume': True,
            },
            {
                'username': 'maya',
                'email': 'maya@student.edu',
                'first_name': 'Maya',
                'last_name': 'Lin',
                'profile': {
                    'full_name': 'Maya Lin',
                    'phone': '+91 9811223344',
                    'college': 'National Institute of Technology',
                    'department': 'Information Technology',
                    'cgpa': '9.10',
                    'graduation_year': 2026,
                    'skills': 'Python, FastAPI, PostgreSQL, Docker, React, TypeScript',
                    'summary': 'Backend and cloud engineering student passionate about distributed systems and developer tools.',
                    'experience': 'Backend Engineering Intern at CloudScale: Optimized API latency by 35% and automated CI pipelines.',
                    'education': 'B.Tech in Information Technology (2022 - 2026)',
                },
                'attach_resume': True,
            },
            {
                'username': 'arjun',
                'email': 'arjun@student.edu',
                'first_name': 'Arjun',
                'last_name': 'Mehta',
                'profile': {
                    'full_name': 'Arjun Mehta',
                    'phone': '+91 9822334455',
                    'college': 'National Institute of Technology',
                    'department': 'Electronics & Communication',
                    'cgpa': '8.20',
                    'graduation_year': 2026,
                    'skills': 'Java, Spring Boot, SQL',
                    'summary': 'Final-year undergraduate exploring software engineering roles.',
                    'experience': '',
                    'education': 'B.Tech in ECE (2022 - 2026)',
                },
                'attach_resume': False,
            },
        ]

        student_users = {}
        for spec in students_spec:
            user, created = User.objects.get_or_create(
                username=spec['username'],
                defaults={
                    'email': spec['email'],
                    'first_name': spec['first_name'],
                    'last_name': spec['last_name'],
                    'role': User.ROLE_STUDENT,
                    'is_active': True,
                },
            )
            if created:
                user.set_password(spec.get('password', 'StudentPass123!'))
                user.save()

            profile, _ = StudentProfile.objects.get_or_create(
                user=user,
                defaults=spec['profile'],
            )
            if spec['attach_resume'] and not profile.resume:
                profile.resume.save(
                    f"{spec['username']}_resume.pdf",
                    ContentFile(SAMPLE_PDF_BYTES),
                    save=True,
                )
            student_users[spec['username']] = user

        # 3. Twelve Jobs from Different Companies
        today = timezone.localdate()
        now = timezone.now()
        jobs_spec = [
            {
                'title': 'UI/UX Designer',
                'company': 'Gojek',
                'location': 'West Jakarta, Jakarta',
                'job_type': Job.JOB_TYPE_FULL_TIME,
                'salary_range': '$75k - $95k',
                'required_skills': 'Figma, UI, UX, Tailwind CSS, Prototyping',
                'description': 'Design intuitive consumer mobility and fintech product journeys across mobile and web.',
                'days_ago': 2,
            },
            {
                'title': 'Web Designer',
                'company': 'Shopee Indonesia',
                'location': 'South Jakarta, Jakarta',
                'job_type': Job.JOB_TYPE_FULL_TIME,
                'salary_range': '$65k - $85k',
                'required_skills': 'React, Tailwind CSS, Figma, HTML, CSS',
                'description': 'Craft high-converting e-commerce web experiences and responsive design systems.',
                'days_ago': 2,
            },
            {
                'title': 'UI Designer',
                'company': 'Traveloka',
                'location': 'Bandung, West Java',
                'job_type': Job.JOB_TYPE_FULL_TIME,
                'salary_range': '$70k - $90k',
                'required_skills': 'Figma, Design Systems, React, UX Research',
                'description': 'Collaborate with product managers and engineers to streamline travel booking flows.',
                'days_ago': 2,
            },
            {
                'title': 'Motion Designer',
                'company': 'Agoda',
                'location': 'North Jakarta, Jakarta',
                'job_type': Job.JOB_TYPE_INTERNSHIP,
                'salary_range': '$2.5k / month',
                'required_skills': 'Figma, After Effects, UI Animation',
                'description': 'Create delightful micro-interactions and product motion assets for global campaigns.',
                'days_ago': 3,
            },
            {
                'title': 'UX Researcher',
                'company': 'Tokopedia',
                'location': 'Tangerang, Banten',
                'job_type': Job.JOB_TYPE_FULL_TIME,
                'salary_range': '$68k - $88k',
                'required_skills': 'UX Research, Usability Testing, Figma',
                'description': 'Lead qualitative interviews and usability benchmarks to guide merchant tools.',
                'days_ago': 4,
            },
            {
                'title': 'Full Stack Engineer',
                'company': 'Grab',
                'location': 'Singapore / Remote',
                'job_type': Job.JOB_TYPE_FULL_TIME,
                'salary_range': '$90k - $120k',
                'required_skills': 'Python, Django, React, SQL, Docker',
                'description': 'Build resilient APIs and internal analytics dashboards powering driver onboarding.',
                'days_ago': 1,
            },
            {
                'title': 'Backend Software Engineer',
                'company': 'Razorpay',
                'location': 'Bengaluru, India',
                'job_type': Job.JOB_TYPE_FULL_TIME,
                'salary_range': '18 LPA - 24 LPA',
                'required_skills': 'Python, Django, SQL, Redis, REST APIs',
                'description': 'Scale high-throughput payment settlement services and merchant reporting endpoints.',
                'days_ago': 1,
            },
            {
                'title': 'Frontend Developer Intern',
                'company': 'Notion',
                'location': 'Remote',
                'job_type': Job.JOB_TYPE_INTERNSHIP,
                'salary_range': '$4k / month',
                'required_skills': 'React, TypeScript, Tailwind CSS, Figma',
                'description': 'Ship collaborative workspace UI components with a focus on keyboard accessibility.',
                'days_ago': 3,
            },
            {
                'title': 'Software Engineer (New Grad)',
                'company': 'Atlassian',
                'location': 'Bengaluru, India',
                'job_type': Job.JOB_TYPE_FULL_TIME,
                'salary_range': '22 LPA - 28 LPA',
                'required_skills': 'Java, Python, React, SQL, Docker',
                'description': 'Join engineering teams building next-generation developer collaboration workflows.',
                'days_ago': 5,
            },
            {
                'title': 'Product Engineer',
                'company': 'Stripe',
                'location': 'Remote',
                'job_type': Job.JOB_TYPE_FULL_TIME,
                'salary_range': '$115k - $140k',
                'required_skills': 'React, TypeScript, Python, SQL',
                'description': 'Deliver developer-first billing interfaces and high-reliability checkout experiences.',
                'days_ago': 6,
            },
            {
                'title': 'Data & Backend Analyst',
                'company': 'Swiggy',
                'location': 'Hyderabad, India',
                'job_type': Job.JOB_TYPE_FULL_TIME,
                'salary_range': '14 LPA - 18 LPA',
                'required_skills': 'Python, SQL, Django, Analytics',
                'description': 'Analyze logistics pipelines and automate internal placement & operations tooling.',
                'days_ago': 7,
            },
            {
                'title': 'Design Systems Intern',
                'company': 'Figma',
                'location': 'San Francisco / Remote',
                'job_type': Job.JOB_TYPE_INTERNSHIP,
                'salary_range': '$4.5k / month',
                'required_skills': 'Figma, React, CSS, Design Systems',
                'description': 'Partner with designers and frontend engineers to expand component token libraries.',
                'days_ago': 8,
            },
        ]

        job_objs = {}
        for spec in jobs_spec:
            job, created = Job.objects.get_or_create(
                title=spec['title'],
                company=spec['company'],
                defaults={
                    'location': spec['location'],
                    'job_type': spec['job_type'],
                    'salary_range': spec['salary_range'],
                    'required_skills': spec['required_skills'],
                    'description': spec['description'],
                    'deadline': today + timedelta(days=30),
                    'is_active': True,
                },
            )
            if created:
                Job.objects.filter(pk=job.pk).update(
                    created_at=now - timedelta(days=spec['days_ago'])
                )
            job_objs[f"{spec['company']}:{spec['title']}"] = job

        # 4. Applications in all four statuses (using save() so status-change signals create notifications)
        applications_spec = [
            ('kusumapriya', 'Gojek:UI/UX Designer', Application.STATUS_SELECTED),
            ('kusumapriya', 'Shopee Indonesia:Web Designer', Application.STATUS_SELECTED),
            ('kusumapriya', 'Traveloka:UI Designer', Application.STATUS_SHORTLISTED),
            ('kusumapriya', 'Agoda:Motion Designer', Application.STATUS_APPLIED),
            ('kusumapriya', 'Tokopedia:UX Researcher', Application.STATUS_REJECTED),
            ('kusumapriya', 'Grab:Full Stack Engineer', Application.STATUS_SHORTLISTED),
            ('maya', 'Razorpay:Backend Software Engineer', Application.STATUS_SHORTLISTED),
            ('maya', 'Stripe:Product Engineer', Application.STATUS_APPLIED),
            ('maya', 'Atlassian:Software Engineer (New Grad)', Application.STATUS_SELECTED),
            ('arjun', 'Swiggy:Data & Backend Analyst', Application.STATUS_APPLIED),
        ]

        app_objs = {}
        for uname, job_key, target_status in applications_spec:
            student = student_users[uname]
            job = job_objs[job_key]
            app, created = Application.objects.get_or_create(
                student=student,
                job=job,
                defaults={'status': Application.STATUS_APPLIED},
            )
            # Transition status via save() when newly created so Django signal generates Notification
            if created and target_status != Application.STATUS_APPLIED:
                app.status = target_status
                app.save()
            app_objs[f'{uname}:{job_key}'] = app

        # 5. Upcoming Interview Schedules
        interviews_spec = [
            ('kusumapriya:Agoda:Motion Designer', 'Technical Test', 2, InterviewSchedule.MODE_ONLINE),
            ('kusumapriya:Traveloka:UI Designer', 'User Interview', 3, InterviewSchedule.MODE_ONLINE),
            ('kusumapriya:Gojek:UI/UX Designer', 'Contract Reading', 4, InterviewSchedule.MODE_OFFLINE),
            ('kusumapriya:Grab:Full Stack Engineer', 'System Design Round', 5, InterviewSchedule.MODE_ONLINE),
            ('maya:Razorpay:Backend Software Engineer', 'Backend Pairing Round', 3, InterviewSchedule.MODE_ONLINE),
        ]

        for app_key, title, days_ahead, mode in interviews_spec:
            app = app_objs.get(app_key)
            if app and not InterviewSchedule.objects.filter(application=app, title=title).exists():
                InterviewSchedule.objects.create(
                    application=app,
                    title=title,
                    date_time=(now + timedelta(days=days_ahead)).replace(hour=10, minute=0, second=0, microsecond=0),
                    mode=mode,
                )

        # Ensure primary student has at least one notification if all apps started as Applied
        if not Notification.objects.filter(user=student_users['kusumapriya']).exists():
            Notification.objects.create(
                user=student_users['kusumapriya'],
                message='Welcome to Jobflow! Your placement profile is live.',
            )

        self.stdout.write(
            self.style.SUCCESS(
                f'Demo data ready: {User.objects.filter(role=User.ROLE_ADMIN).count()} admin, '
                f'{User.objects.filter(role=User.ROLE_STUDENT).count()} students, '
                f'{Job.objects.count()} jobs, '
                f'{Application.objects.count()} applications, '
                f'{InterviewSchedule.objects.count()} interviews, '
                f'{Notification.objects.count()} notifications.'
            )
        )
