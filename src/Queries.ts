export const tableToCreate = "data_summary";

export const checkTableQuery = `SELECT to_regclass('public.${tableToCreate}');`;
export const currentDbQuery = `SELECT current_database();`;
export const fetchQuery = `SELECT origin, app, requested_time FROM ${tableToCreate};`;

export const createTableQuery = `CREATE TABLE IF NOT EXISTS ${tableToCreate} (
                                 id SERIAL PRIMARY KEY,
                                 origin VARCHAR(255),
                                 app VARCHAR(255),
                                 user_guid VARCHAR(255),
                                 requested_time VARCHAR(255),
                                 number_of_pages INTEGER,
                                 file VARCHAR(255));`;

export const insertQuery = `INSERT INTO ${tableToCreate}
                            (origin, app, user_guid, requested_time, number_of_pages, file)
                            VALUES ($1, $2, $3, $4, $5, $6)
                            RETURNING id`;
