class Course():
    def __init__(self, course_id, title, description, instructor):
        self.course_id = course_id
        self.title = title
        self.description = description
        self.instructor = instructor
        self.students = []

    def enroll_student(self, student):
        if student not in self.students:
            self.students.append(student)
            return True
        return False

    def remove_student(self, student):
        if student in self.students:
            self.students.remove(student)
            return True
        return False

    def get_course_info(self):
        return {
            "course_id": self.course_id,
            "title": self.title,
            "description": self.description,
            "instructor": self.instructor,
            "students_enrolled": len(self.students)
        }
    
class Admin():
    def __init__(self, admin_id, name):
        self.admin_id = admin_id
        self.name = name

    def create_course(self, course_id, title, description, instructor):
        return Course(course_id, title, description, instructor)

    def delete_course(self, course):
        del course