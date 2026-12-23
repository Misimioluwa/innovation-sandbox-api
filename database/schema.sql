CREATE TABLE IF NOT EXISTS ideas (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    submitted_by VARCHAR(100) NOT NULL,
    category VARCHAR(100) NOT NULL,
    votes INTEGER NOT NULL DEFAULT 0 CHECK (votes >= 0),
    status VARCHAR(30) NOT NULL DEFAULT 'Submitted'
        CHECK (status IN (
            'Submitted',
            'Under Review',
            'Approved',
            'Rejected',
            'Completed'
        )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'user'
        CHECK (role IN ('user', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE ideas
ADD COLUMN IF NOT EXISTS user_id INTEGER
REFERENCES users(id) ON DELETE RESTRICT;

CREATE TABLE IF NOT EXISTS idea_votes (
    idea_id INTEGER NOT NULL
        REFERENCES ideas(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (idea_id, user_id)
);