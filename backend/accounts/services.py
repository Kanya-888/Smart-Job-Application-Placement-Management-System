"""
Rule-based Resume Strength scoring service.

Each of the four resume sections is scored out of 100 based on profile completeness:
1. Profile Summary (0-100): full_name (20) + phone (15) + summary text depth (up to 45) + uploaded PDF resume (20).
2. Work Experience (0-100): length/detail of experience description (0 -> 0, <15 chars -> 30, 15-49 -> 55, 50-119 -> 80, 120+ -> 100).
3. Skills (0-100): count of comma-separated skills (0 -> 0, 1 -> 25, 2 -> 45, 3 -> 65, 4 -> 80, 5 -> 90, 6+ -> 100).
4. Education (0-100): college (25) + department (20) + cgpa (20) + graduation_year (15) + education details (20).

The overall score is the arithmetic mean of all four section scores (25% weight each),
returned alongside actionable improvement tips for any incomplete section.
"""


def calculate_resume_strength(profile):
    """Compute overall %, 4-section breakdown, and actionable tips for a StudentProfile."""
    tips = []

    # 1. Profile Summary score (max 100)
    summary_score = 0
    if profile.full_name.strip():
        summary_score += 20
    else:
        tips.append('Add your full name so recruiters can identify your profile.')

    if profile.phone.strip():
        summary_score += 15
    else:
        tips.append('Add a contact phone number for interview coordination.')

    summary_len = len(profile.summary.strip())
    if summary_len >= 60:
        summary_score += 45
    elif summary_len >= 25:
        summary_score += 30
        tips.append('Expand your Profile Summary (60+ characters) to highlight your career goals.')
    elif summary_len > 0:
        summary_score += 15
        tips.append('Write a stronger Profile Summary describing your core strengths and target role.')
    else:
        tips.append('Add a Profile Summary introducing your background and career focus.')

    if profile.resume:
        summary_score += 20
    else:
        tips.append('Upload your PDF resume (max 2 MB) to unlock job applications and boost your score.')

    # 2. Work Experience score (max 100)
    exp_len = len(profile.experience.strip())
    if exp_len >= 120:
        experience_score = 100
    elif exp_len >= 50:
        experience_score = 80
        tips.append('Add measurable outcomes or tools used in your Work Experience section.')
    elif exp_len >= 15:
        experience_score = 55
        tips.append('Include more details about internships, projects, or part-time roles in Work Experience.')
    elif exp_len > 0:
        experience_score = 30
        tips.append('Expand your Work Experience with roles, responsibilities, and duration.')
    else:
        experience_score = 0
        tips.append('Add internships, academic projects, or work experience to stand out.')

    # 3. Skills score (max 100)
    skills_list = profile.get_skills_list()
    skill_count = len(skills_list)
    skill_score_table = {0: 0, 1: 25, 2: 45, 3: 65, 4: 80, 5: 90}
    skills_score = skill_score_table.get(skill_count, 100)
    if skill_count < 6:
        tips.append('List at least 6 relevant technical and soft skills (comma-separated) for better job matches.')

    # 4. Education score (max 100)
    education_score = 0
    missing_edu = []
    if profile.college.strip():
        education_score += 25
    else:
        missing_edu.append('college')
    if profile.department.strip():
        education_score += 20
    else:
        missing_edu.append('department')
    if profile.cgpa is not None:
        education_score += 20
    else:
        missing_edu.append('CGPA')
    if profile.graduation_year is not None:
        education_score += 15
    else:
        missing_edu.append('graduation year')
    if len(profile.education.strip()) >= 10:
        education_score += 20
    else:
        missing_edu.append('degree/coursework details')

    if missing_edu:
        tips.append(f"Complete your Education section ({', '.join(missing_edu)}).")

    overall_score = round((summary_score + experience_score + skills_score + education_score) / 4)

    breakdown = [
        {'key': 'profile_summary', 'label': 'Profile Summary', 'score': summary_score},
        {'key': 'work_experience', 'label': 'Work Experience', 'score': experience_score},
        {'key': 'skills', 'label': 'Skills', 'score': skills_score},
        {'key': 'education', 'label': 'Education', 'score': education_score},
    ]

    return {
        'overall_score': overall_score,
        'breakdown': breakdown,
        'scores': {
            'profile_summary': summary_score,
            'work_experience': experience_score,
            'skills': skills_score,
            'education': education_score,
        },
        'tips': tips[:5],
    }
