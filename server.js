const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Set up EJS as the template engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middlewares to parse incoming request data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// In-Memory Database (Temporary Server-Side Storage with pre-loaded mock records)
const submissions = [
    {
        id: 1,
        name: "Sarah Jenkins",
        email: "sarah.jenkins@cybercore.com",
        phone: "9876543210",
        department: "Design",
        message: "Transitioning our registry pipeline to FeedbackFlow cut down ingestion bugs by 85%. The client validations prevent users from submitting incorrect entries.",
        submittedAt: "10:15 AM"
    },
    {
        id: 2,
        name: "Marcus Reyes",
        email: "marcus.reyes@synclink.dev",
        phone: "8765432109",
        department: "Development",
        message: "The responsiveness of FeedbackFlow is incredible! It works perfectly on my tablet while checking telemetry logs on site. A great piece of UI design.",
        submittedAt: "11:20 AM"
    }
];

// Helper function to validate email structure
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Reusable validator for submissions (creates & updates)
function validateSubmission(data, isUpdate = false) {
    const { name, email, phone, department, password, message } = data;
    const errors = [];
    
    if (!name || name.trim().length < 3) {
        errors.push('Full Name must be at least 3 characters long.');
    }
    
    if (!email || !isValidEmail(email)) {
        errors.push('Please enter a valid email address.');
    }
    
    if (!phone || !/^\d{10}$/.test(phone.trim())) {
        errors.push('Phone Number must be a valid 10-digit number.');
    }
    
    const validDepartments = ['Development', 'Design', 'Marketing', 'HR'];
    if (!department || !validDepartments.includes(department)) {
        errors.push('Please select a valid department from the list.');
    }
    
    // Validate password: on create, it's always required. On update, it's optional but if provided it must be valid.
    if (!isUpdate || password) {
        if (!password || password.length < 8) {
            errors.push('Password must be at least 8 characters long.');
        } else {
            const hasNumber = /\d/.test(password);
            const hasUpper = /[A-Z]/.test(password);
            const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
            if (!hasNumber || !hasUpper || !hasSpecial) {
                errors.push('Password must contain at least one number, one uppercase letter, and one special character.');
            }
        }
    }
    
    if (!message || message.trim().length === 0) {
        errors.push('Message / Feedback content cannot be empty.');
    }
    
    return errors;
}

// Serve the SPA shell
app.get('/', (req, res) => {
    res.render('app', {
        title: 'FeedbackFlow | Single-Page Application Console',
        initialSubmissions: submissions
    });
});

// GET Endpoint: List all submissions
app.get('/api/submissions', (req, res) => {
    res.json({ success: true, submissions });
});

// GET Endpoint: Fetch single submission details
app.get('/api/submissions/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const submission = submissions.find(s => s.id === id);
    if (!submission) {
        return res.status(404).json({ success: false, errors: ['Submission not found.'] });
    }
    res.json({ success: true, submission });
});

// POST Endpoint: Create submission
app.post('/api/submissions', (req, res) => {
    const errors = validateSubmission(req.body, false);
    if (errors.length > 0) {
        return res.status(400).json({ success: false, errors });
    }
    
    const { name, email, phone, department, message } = req.body;
    const newSubmission = {
        id: submissions.length > 0 ? Math.max(...submissions.map(s => s.id)) + 1 : 1,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        department: department,
        message: message.trim(),
        submittedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    submissions.push(newSubmission);
    res.status(201).json({ success: true, submission: newSubmission, submissions });
});

// PUT Endpoint: Update submission
app.put('/api/submissions/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const submissionIdx = submissions.findIndex(s => s.id === id);
    if (submissionIdx === -1) {
        return res.status(404).json({ success: false, errors: ['Submission not found.'] });
    }
    
    const errors = validateSubmission(req.body, true);
    if (errors.length > 0) {
        return res.status(400).json({ success: false, errors });
    }
    
    const { name, email, phone, department, message } = req.body;
    const updatedSubmission = {
        ...submissions[submissionIdx],
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        department: department,
        message: message.trim()
    };
    
    submissions[submissionIdx] = updatedSubmission;
    res.json({ success: true, submission: updatedSubmission, submissions });
});

// DELETE Endpoint: Remove submission
app.delete('/api/submissions/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const submissionIdx = submissions.findIndex(s => s.id === id);
    if (submissionIdx === -1) {
        return res.status(404).json({ success: false, errors: ['Submission not found.'] });
    }
    
    submissions.splice(submissionIdx, 1);
    res.json({ success: true, submissions });
});

// POST Endpoint: Legacy endpoint for backward compatibility
app.post('/api/submit', (req, res) => {
    const errors = validateSubmission(req.body, false);
    if (errors.length > 0) {
        return res.status(400).json({ success: false, errors });
    }
    
    const { name, email, phone, department, message } = req.body;
    const newSubmission = {
        id: submissions.length > 0 ? Math.max(...submissions.map(s => s.id)) + 1 : 1,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        department: department,
        message: message.trim(),
        submittedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    submissions.push(newSubmission);
    res.json({ success: true, submission: newSubmission, submissions });
});

// Start the server
app.listen(PORT, () => {
    const url = `http://localhost:${PORT}`;
    console.log(`Server is running at ${url}`);
    
    // Automatically open browser on startup (Windows-compatible)
    if (process.platform === 'win32') {
        require('child_process').exec(`cmd.exe /c start ${url}`);
    }
});
