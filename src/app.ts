import express from "express";
type IdeaStatus =
    | "Submitted"
    | "Under Review"
    | "Approved"
    | "Rejected"
    | "Completed";

    function isValidStatus(value: unknown): value is IdeaStatus {
    return value === "Submitted" ||
           value === "Under Review" ||
           value === "Approved" ||
           value === "Rejected" ||
           value === "Completed";
}

interface Idea {
    id: number;
    title: string;
    description: string;
    submittedBy: string;
    category: string;
    votes: number;
    status: IdeaStatus;
}

function isValidString(value: unknown): value is string {
    return typeof value === "string" && value.trim().length > 0;
}
const ideas: Idea[] = [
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
    const { search , category, status, sort } = req.query;

    let results = [...ideas];

    // Validate the search parameter

    if (search !== undefined && !isValidString(search)) {
        return res.status(400).json({
            error: "Invalid search parameter"
        });
    }

    // Search by title or description
    if (search) {
        const searchTerm = search.trim().toLowerCase();
        results = results.filter((i) => i.title.toLowerCase().includes(searchTerm) || i.description.toLowerCase().includes(searchTerm));
    }
    // Validate the category parameter
    if (category !== undefined && !isValidString(category)) {
        return res.status(400).json({
            error: "Invalid category parameter"
        });
    }
    // Filter by category
    if (category) {
        results = results.filter((i) => i.category === category);
    }

        // Validate the status parameter
    if (status !== undefined && !isValidStatus(status)) {
        return res.status(400).json({
            error: "Invalid status parameter"
        });
    }

    // Filter by status
    if (status) {
        results = results.filter((i) => i.status === status);
    }

    // Validate the sort parameter
    if (sort !== undefined && sort !== "votes") {
        return res.status(400).json({
            error: "Invalid sort parameter"
        });
    }
    
    // Sort by votes
    if (sort === "votes") {
        results = results.sort((a, b) => b.votes - a.votes);
    }

    res.status(200).json(results);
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
    const newIdea: Idea = {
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

app.patch("/api/ideas/:id", (req, res) => {
    const id = Number(req.params.id);

    // 1. Validate the ID
    if(!Number.isInteger(id) || id <= 0){
        return res.status(400).json({
            error: "Invalid idea ID"
        });

    };
    // 2. Find the matching idea
        const matchingIdea = ideas.find((i) => i.id === id);

    // 3. Validate the request body and the existence of the matching idea
        if (typeof req.body !== "object" || req.body === null || Array.isArray(req.body)) {
            return res.status(400).json({ error: "Invalid request body" });
        }
        if (!matchingIdea) {
            return res.status(404).json({ error: "Idea not found" });
        }
    // 4. Extract allowed properties
        const { title, description, category, status } = req.body;
    // 5. Validate supplied properties
        if (title !== undefined && (!isValidString(title))) {
            return res.status(400).json({
                error: "Invalid title"
            });
        }
        if (status !== undefined && !isValidStatus(status)) {
            return res.status(400).json({
                error: "Invalid status"
            });
        }
        if (description !== undefined && !isValidString(description) ) {
            return res.status(400).json({
                error: "Invalid description"
            });
        }
        if (category !== undefined && !isValidString(category)) {
            return res.status(400).json({
                error: "Invalid category"
            });
        }
        // Check if at least one valid field is provided for update
        if (
        title === undefined &&
        description === undefined &&
        category === undefined &&
        status === undefined
        ) {
        return res.status(400).json({
            error: "No valid fields provided for update"
        });
        }
    // 6. Update the matching idea
        if (title !== undefined) {
            matchingIdea.title = title.trim();
        }
        if (description !== undefined) {
            matchingIdea.description = description.trim();
        }
        if (category !== undefined) {
            matchingIdea.category = category.trim();
        }
        if (status !== undefined) {
            matchingIdea.status = status;
        }
    // 7. Return the updated idea
    res.status(200).json(matchingIdea);
});

app.delete("/api/ideas/:id", (req, res) => {
    const id = Number(req.params.id);

    // Validate the ID
    if (!Number.isInteger(id) || id <= 0){
        return res.status(400).json({
            error: "Invalid idea ID"
        });
    };
    // Find the index of the matching idea
    const index =  ideas.findIndex((i) => i.id === id);
    // Return 404 if it does not exist
    if (index === -1) {
        return res.status(404).json({ error: "Idea not found" });
    };
    // Remove the idea from the array
    ideas.splice(index, 1);

    // Return HTTP 204
    res.status(204).send();
});

app.post("/api/ideas/:id/vote", (req, res) => {
    const id = Number(req.params.id);

    // Validate the ID
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            error: "Invalid idea ID"
        });
    }
    // Find the matching idea
    const matchingIdea = ideas.find((i) => i.id === id);
    // Handle missing idea
    if (!matchingIdea) {
        return res.status(404).json({ error: "Idea not found" });
    }
    // Increment votes
    matchingIdea.votes += 1;
    // Return the updated idea
    res.status(200).json(matchingIdea);
});
export default app;