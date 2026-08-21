CREATE TABLE projects (
 id SERIAL PRIMARY KEY,
 name TEXT,
 state TEXT,
 sector TEXT,
 sanctioned_amount NUMERIC,
 expenditure NUMERIC,
 completion_percent NUMERIC,
 risk_score NUMERIC,
 created_at TIMESTAMP DEFAULT NOW()
);
