import express from "express";
function isValidString(value) {
    return typeof value === "string" && value.trim().length > 0;
}
const ideas = [
    {
        id: 1,
        title: "AI Travel Assistant",
        description: "An AI assistant that helps customers find suitable travel extras.",
        submittedBy: "Misimi",
        category: "Artificial Intelligence",
        votes: 12,
        status: "Submitted"
    },
    {
        id: 2,
        title: "Automated Cloud Cost Optimisation",
        description: "Identify underutilised cloud resources and recommend savings.",
        submittedBy: "John",
        category: "Cloud Computing",
        votes: 8,
        status: "Submitted"
    },
    {
        id: 3,
        title: "Intelligent Fraud Detection",
        description: "Identify suspicious booking activities using behavioural analysis.",
        submittedBy: "Sarah",
        category: "Cyber Security",
        votes: 15,
        status: "Submitted"
    }
];
let nextId = 4;
const app = express();
app.use(express.json());
app.get("/health", (req, res) => {
    res.status(200).json({
        status: "healthy"
    });
});
app.get("/api/ideas", (req, res) => {
    res.status(200).json(ideas);
});
app.get("/api/ideas/:id", (req, res) => {
    const id = Number(req.params.id);
    // Validate the ID
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            error: "Invalid idea ID"
        });
    }
    // Find the matching idea
    const matchingIdea = ideas.find((i) => i.id === id);
    // Handle a missing idea
    if (!matchingIdea) {
        return res.status(404).json({ error: "Idea not found" });
    }
    // Return the matching idea
    res.status(200).json(matchingIdea);
});
app.post("/api/ideas", (req, res) => {
    // Check that the request body is a valid object
    if (typeof req.body !== "object" || req.body === null || Array.isArray(req.body)) {
        return res.status(400).json({ error: "Invalid request body" });
    }
    // Extract the required fields
    const { title, description, submittedBy, category } = req.body;
    // Validate the fields
    if (!isValidString(title) || !isValidString(description) || !isValidString(submittedBy) || !isValidString(category)) {
        return res.status(400).json({ error: "Invalid field values" });
    }
    // Create a new Idea object
    const newIdea = {
        id: nextId++,
        title: title.trim(),
        description: description.trim(),
        submittedBy: submittedBy.trim(),
        category: category.trim(),
        votes: 0,
        status: "Submitted"
    };
    // Add the idea to the array
    ideas.push(newIdea);
    // Return the newly created idea
    res.status(201).json(newIdea);
});
export default app;
