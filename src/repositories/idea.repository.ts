import pool from "../config/database.js";
import type {
    Idea,
    IdeaFilters,
    UpdateIdeaInput,
    VoteResult
} from "../models/idea.model.js";

const IDEA_COLUMNS = `
    id,
    title,
    description,
    submitted_by AS "submittedBy",
    user_id AS "userId",
    category,
    votes,
    status
`;

/** Escapes PostgreSQL ILIKE wildcard characters so user search input is matched literally. */
function escapeLikePattern(value: string): string {
    return value.replace(/[\\%_]/g, "\\$&");
}

export async function findAll(filters: IdeaFilters = {}): Promise<Idea[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (filters.search) {
        const pattern = `%${escapeLikePattern(filters.search.trim())}%`;
        values.push(pattern);
        const param = `$${values.length}`;
        conditions.push(
            `(title ILIKE ${param} ESCAPE '\\' OR description ILIKE ${param} ESCAPE '\\')`
        );
    }

    if (filters.category) {
        values.push(filters.category.trim());
        conditions.push(`category = $${values.length}`);
    }

    if (filters.status) {
        values.push(filters.status);
        conditions.push(`status = $${values.length}`);
    }

    const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const orderByClause =
        filters.sort === "votes"
            ? "ORDER BY votes DESC, id ASC"
            : "ORDER BY id ASC";

    const result = await pool.query<Idea>(
        `SELECT ${IDEA_COLUMNS}
         FROM ideas
         ${whereClause}
         ${orderByClause}`,
        values
    );

    return result.rows;
}

export async function findById(id: number): Promise<Idea | undefined> {
    const result = await pool.query<Idea>(
        `SELECT ${IDEA_COLUMNS}
         FROM ideas
         WHERE id = $1`,
        [id]
    );

    return result.rows[0];
}

export async function insert(idea: Omit<Idea, "id">): Promise<Idea> {
    const result = await pool.query<Idea>(
        `INSERT INTO ideas
            (title, description, submitted_by, user_id, category, votes, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING ${IDEA_COLUMNS}`,
        [
            idea.title,
            idea.description,
            idea.submittedBy,
            idea.userId,
            idea.category,
            idea.votes,
            idea.status
        ]
    );

    const createdIdea = result.rows[0];
    if (!createdIdea) {
        throw new Error("Failed to create idea");
    }

    return createdIdea;
}

export async function update(
    id: number,
    updates: UpdateIdeaInput
): Promise<Idea | undefined> {
    const fields: string[] = [];
    const values: unknown[] = [];

    if (updates.title !== undefined) {
        values.push(updates.title);
        fields.push(`title = $${values.length}`);
    }

    if (updates.description !== undefined) {
        values.push(updates.description);
        fields.push(`description = $${values.length}`);
    }

    if (updates.category !== undefined) {
        values.push(updates.category);
        fields.push(`category = $${values.length}`);
    }

    if (updates.status !== undefined) {
        values.push(updates.status);
        fields.push(`status = $${values.length}`);
    }

    // No columns to mutate; return the current record as-is.
    if (fields.length === 0) {
        return findById(id);
    }

    values.push(id);
    const result = await pool.query<Idea>(
        `UPDATE ideas
         SET ${fields.join(", ")}
         WHERE id = $${values.length}
         RETURNING ${IDEA_COLUMNS}`,
        values
    );

    return result.rows[0];
}

export async function voteOnce(
    ideaId: number,
    userId: number
): Promise<VoteResult> {

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const existingIdea = await client.query(
            `SELECT id FROM ideas
             WHERE id = $1 FOR UPDATE`,
            [ideaId]
        );

        if (existingIdea.rowCount === 0) {
            await client.query("ROLLBACK");
            return { outcome: "not_found" };
        }

        const vote = await client.query(
            `INSERT INTO idea_votes (idea_id, user_id)
             VALUES ($1, $2)
             ON CONFLICT (idea_id, user_id) DO NOTHING`,
            [ideaId, userId]
        );

        if (vote.rowCount === 0) {
            await client.query("ROLLBACK");
            return { outcome: "already_voted" };
        }

        const result = await client.query<Idea>(
            `UPDATE ideas
             SET votes = votes + 1
             WHERE id = $1
             RETURNING ${IDEA_COLUMNS}`,
            [ideaId]
        );

        const idea = result.rows[0];

        if (!idea) {
            throw new Error("Failed to update votes");
        }

        await client.query("COMMIT");

        return { outcome: "voted", idea };

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
}

export async function deleteById(id: number): Promise<boolean> {
    const result = await pool.query(`DELETE FROM ideas WHERE id = $1`, [id]);
    return (result.rowCount ?? 0) > 0;
}

