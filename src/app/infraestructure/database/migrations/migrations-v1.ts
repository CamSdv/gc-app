export const MIGRATION_V1 = `
CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY NOT NULL,
    userId TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    photoLocalPath TEXT NOT NULL,
    photoRemoteUrl TEXT,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    weather TEXT,
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL,
    syncStatus TEXT NOT NULL,
    status TEXT NOT NULL
);
`;
