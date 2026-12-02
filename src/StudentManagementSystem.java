import java.util.ArrayList;
import java.util.Scanner;

/**
 * A beginner-friendly console application for managing student records.
 * Save as StudentManagementSystem.java and run with Java 8 or newer.
 */
public class StudentManagementSystem {
    private static final Scanner INPUT = new Scanner(System.in);
    private static final ArrayList<Student> students = new ArrayList<>();

    public static void main(String[] args) {
        boolean running = true;
        System.out.println("=== Student Management System ===");

        while (running) {
            showMenu();
            int choice = readInt("Choose an option: ");

            switch (choice) {
                case 1: addStudent(); break;
                case 2: listStudents(); break;
                case 3: findStudent(); break;
                case 4: updateStudent(); break;
                case 5: deleteStudent(); break;
                case 0:
                    running = false;
                    System.out.println("Goodbye!");
                    break;
                default:
                    System.out.println("Please choose a number from 0 to 5.");
            }
        }
        INPUT.close();
    }

    private static void showMenu() {
        System.out.println("\n1. Add student");
        System.out.println("2. List students");
        System.out.println("3. Find student by ID");
        System.out.println("4. Update student name and course");
        System.out.println("5. Delete student");
        System.out.println("0. Exit");
    }

    private static void addStudent() {
        int id = readInt("Student ID: ");
        if (findById(id) != null) {
            System.out.println("That ID is already in use.");
            return;
        }
        String name = readText("Student name: ");
        String course = readText("Course: ");
        students.add(new Student(id, name, course));
        System.out.println("Student added.");
    }

    private static void listStudents() {
        if (students.isEmpty()) {
            System.out.println("There are no student records yet.");
            return;
        }
        System.out.println("\n--- Student records ---");
        // Polymorphism: each Student supplies its own displayDetails implementation.
        for (Person person : students) {
            person.displayDetails();
        }
    }

    private static void findStudent() {
        int id = readInt("Enter student ID: ");
        Student student = findById(id);
        if (student == null) {
            System.out.println("No student found with that ID.");
        } else {
            student.displayDetails();
        }
    }

    private static void updateStudent() {
        int id = readInt("Enter student ID to update: ");
        Student student = findById(id);
        if (student == null) {
            System.out.println("No student found with that ID.");
            return;
        }
        student.setName(readText("New name: "));
        student.setCourse(readText("New course: "));
        System.out.println("Student updated.");
    }

    private static void deleteStudent() {
        int id = readInt("Enter student ID to delete: ");
        Student student = findById(id);
        if (student == null) {
            System.out.println("No student found with that ID.");
        } else {
            students.remove(student);
            System.out.println("Student deleted.");
        }
    }

    private static Student findById(int id) {
        for (Student student : students) {
            if (student.getId() == id) return student;
        }
        return null;
    }

    private static int readInt(String prompt) {
        while (true) {
            System.out.print(prompt);
            String line = INPUT.nextLine().trim();
            try {
                return Integer.parseInt(line);
            } catch (NumberFormatException exception) {
                System.out.println("Please enter a whole number.");
            }
        }
    }

    private static String readText(String prompt) {
        while (true) {
            System.out.print(prompt);
            String value = INPUT.nextLine().trim();
            if (!value.isEmpty()) return value;
            System.out.println("This field cannot be empty.");
        }
    }
}

// Abstraction: Person defines what all people in this program must provide.
abstract class Person {
    private String name; // Encapsulation: fields are private.

    protected Person(String name) {
        setName(name);
    }

    public String getName() { return name; }

    public void setName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("Name cannot be empty.");
        }
        this.name = name.trim();
    }

    public abstract void displayDetails();
}

// Inheritance: Student is a kind of Person.
class Student extends Person {
    private final int id;
    private String course;

    public Student(int id, String name, String course) {
        super(name);
        if (id <= 0) throw new IllegalArgumentException("ID must be positive.");
        this.id = id;
        setCourse(course);
    }

    public int getId() { return id; }
    public String getCourse() { return course; }

    public void setCourse(String course) {
        if (course == null || course.trim().isEmpty()) {
            throw new IllegalArgumentException("Course cannot be empty.");
        }
        this.course = course.trim();
    }

    // Polymorphism: Student provides the Person method's specific behavior.
    @Override
    public void displayDetails() {
        System.out.println("ID: " + id + " | Name: " + getName() + " | Course: " + course);
    }
}

