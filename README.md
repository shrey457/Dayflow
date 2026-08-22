# Dayflow HRMS 

Welcome to **Dayflow**, a complete and easy-to-use Human Resource Management System (HRMS). Dayflow helps companies manage their employees, track attendance, handle leave requests, and calculate salaries automatically.

---

## 🛠️ The Tech Stack (Explained Simply)

We built this application using modern, fast, and reliable tools. Here is what we used and why:

- **Next.js & React (The Engine & The View):** This is the core framework. It builds the interactive screens you click on and handles the server logic behind the scenes. It makes the app run very fast.
- **Tailwind CSS v4 (The Paintbrush):** This is how we made the application look beautiful. It helps us build the "glassmorphism" (frosted glass) effects and makes sure the app looks great on both mobile phones and large desktop screens. It also powers the Light and Dark mode switch.
- **Prisma (The Database Translator):** Prisma acts as a bridge between our code and the database. It ensures that when we save an employee's salary or attendance, the data is stored safely and without errors.
- **SQLite (The Storage Cabinet):** This is where all the company data is actually saved. It is a lightweight database that lives right inside the project folder, making it very easy to set up and move around.

---

## ⚙️ How Everything Works

### 3.1 Authentication & Authorization (Logging In & Out)

**3.1.1 Sign Up**
- To keep the system safe, regular employees cannot create their own accounts. Only Admins (HR Managers) can go to the `/register` page to add new people to the company.
- When an Admin adds someone, the system automatically gives them a unique **Employee ID** (like EMP001).
- The Admin enters the person's **Email** and chooses if they are a regular **Employee** or an **Admin**. 
- The system then automatically creates a strong, secure **Password** for them.
- *Behind the Scenes (Tech): The `/api/auth/register` Next.js server route takes this data and uses Prisma to securely write a new `User` record into the SQLite database. We use encryption libraries to scramble the password before saving it.*

**3.1.2 Sign In**
- Users go to the `/login` page and log in using their Employee ID (or Email) and their Password.
- If they type the wrong password, a clear red warning message appears.
- If the login is successful, they are securely taken straight to their Dashboard.
- *Behind the Scenes (Tech): The Next.js server compares the entered password with the encrypted one in SQLite. If it matches, it creates a secure "Session Cookie" using Jose (a security library) so the browser remembers the user is logged in.*

---

### 3.2 Dashboard (The Home Screen)

**3.2.1 Employee Dashboard**
- When regular employees log in, they see a clean home screen with shortcut cards to view their **Profile**, check their **Attendance**, and see their **Leave Requests**.
- At the top of the screen, there is a navigation bar with a notification button (to clock in for work) and a menu to securely **Logout**.
- *Behind the Scenes (Tech): React components render the layout dynamically. Tailwind CSS v4 is used to paint the background with a "backdrop-blur" utility, creating the frosted glass effect.*

**3.2.2 Admin / HR Dashboard**
- When Admins log in, they see a master list of all the employees working at the company.
- They have quick links to view company-wide **Attendance records** and a special alert box for **Leave approvals** that need their attention.
- An Admin can click on any employee's card to jump straight into their file and manage their details.
- *Behind the Scenes (Tech): When the Admin Dashboard loads, a Next.js Server Component asks Prisma to fetch all `User` records from the SQLite database and passes that data straight to the React grid for display.*

---

### 3.3 Employee Profile Management (Personal Files)

**3.3.1 View Profile**
- Profiles are divided into easy-to-read tabs.
- Employees can see their **Personal Details** (like a resume), **Job Details / Documents** (private HR info), and their **Salary Structure** (how much they get paid).

**3.3.2 Edit Profile**
- **Employees** can only change basic information about themselves, like their home address, phone number, and a short bio.
- **Admins** have full power. They can edit any detail, for any employee, at any time.
- *Behind the Scenes (Tech): We use a library called `react-hook-form` to handle typing in the text boxes. When you hit Save, it sends a `PUT` request to our Next.js API, which then tells Prisma to update that specific employee's row in SQLite.*

---

### 3.4 Attendance Management (Clocking In)

**3.4.1 Attendance Tracking**
- **Clocking In/Out:** Employees just click a button at the top of their screen to start their workday and click it again to end it.
- The system automatically records if they are **Present**, **Absent**, working a **Half-Day**, or on **Leave**.
- *Behind the Scenes (Tech): Clicking the check-in button triggers an API route (`/api/attendance/check-in`) that creates a new `Attendance` record in the database using Prisma, saving the exact timestamp of the click.*

**3.4.2 Attendance View**
- **Employee View:** Employees see a calendar showing only their own attendance. They can see how many days they worked this month.
- **Admin View:** Admins get a powerful date-picker. They can select any day in the past or present and instantly see a list of exactly who was at work and who was missing.
- *Behind the Scenes (Tech): The Admin view uses a complex Prisma query to join the `User` table with the `Attendance` table, mapping out who was present on the exact date selected in the React UI.*

---

### 3.5 Leave & Time-Off Management (Taking a Break)

**3.5.1 Apply for Leave (Employee)**
- An employee goes to the "Time-Off" page and clicks "Apply for Time-Off".
- They choose if they need **Paid Leave**, **Sick Leave**, or **Unpaid Leave**. They pick the dates and type in a reason.
- Once they click submit, the request goes into their history list and says **Pending**.
- *Behind the Scenes (Tech): A React Modal (pop-up) collects the dates. When submitted, Prisma creates a `LeaveRequest` record in SQLite linked to that employee's unique ID.*

**3.5.2 Leave Approval (Admin/HR)**
- Admins see a master list of everyone in the company asking for time off.
- With one click of a green checkmark or a red cross, they can **Approve** or **Reject** the request.
- If an Admin rejects a request, they are forced to type a comment explaining why.
- The decision instantly shows up on the employee's screen so they know if their vacation is approved!
- *Behind the Scenes (Tech): Clicking Approve sends a `PATCH` request to the Next.js API, which instructs Prisma to change the `status` column of that specific leave request from "Pending" to "Approved" in the SQLite database.*

---

### 3.6 Payroll/Salary Management (Getting Paid)

**3.6.1 Employee Payroll View**
- Employees can open the "Salary Info" tab on their profile.
- They can clearly see how their paycheck is calculated, but they cannot change any of the numbers (it is "read-only").

**3.6.2 Admin Payroll Control**
- Admins control everything about salaries.
- They can type in a base `Monthly Wage` for an employee.
- The system is very smart. As soon as the Admin types in the monthly wage, it instantly does all the math to figure out the Basic Salary, Taxes, Deductions, and Allowances automatically. This ensures there are zero math errors.
- *Behind the Scenes (Tech): This feature heavily uses React's `useEffect` hook on the client-side. Every time the Admin types a number, React instantly recalculates the percentages (like a live calculator) before Prisma saves the final numbers to the database.*

---

## 🏢 Global Configuration (Customizing for Your Company)
Admins have access to a special **Global Settings** page. Here, they can change the name of the application and upload their own Company Logo. As soon as they save, the entire app (including the login screen and the top menu) changes to display the new logo. This lets any business easily make the app feel like their own!

*Behind the Scenes (Tech): The logo is converted into a base64 string (text) by the browser and stored directly into a special `CompanySettings` table in SQLite. The Top Navigation bar fetches this data every time the app loads.*

## 🚀 Getting Started (How to run this code)
If you want to run this application on your own computer, make sure you have Node.js installed, then type these commands in your terminal:
```bash
# 1. Install all the necessary packages
npm install

# 2. Start the application
npm run dev
```
Finally, open your web browser and go to `http://localhost:3000`.
