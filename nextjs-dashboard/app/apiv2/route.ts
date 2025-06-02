import { NextResponse } from 'next/server';
import postgres from 'postgres';
import { z } from 'zod';

// Create a Postgres client
const sql = postgres(process.env.POSTGRES_URL!, {
    ssl: process.env.NODE_ENV === 'production' ? 'require' : false,
});

// Define schema for input validation
const QuerySchema = z.object({
    amount: z.coerce.number().min(0).default(0),
});

export async function GET(request: Request) {
    try {
        // Get the URL with searchParams
        const { searchParams } = new URL(request.url);

        // Get and validate the amount parameter
        const validatedParams = QuerySchema.safeParse({
            amount: searchParams.get('amount'),
        });

        if (!validatedParams.success) {
            return NextResponse.json(
                { error: 'Invalid amount parameter' },
                { status: 400 }
            );
        }

        const { amount } = validatedParams.data;

        // Execute the query with the amount parameter
        const invoices = await sql`
      SELECT invoices.amount, customers.name
      FROM invoices
      JOIN customers ON invoices.customer_id = customers.id
      WHERE invoices.amount > ${amount}
    `;

        // Return the results
        return NextResponse.json({ invoices });
    } catch (error) {
        console.error('Database Error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch invoice data' },
            { status: 500 }
        );
    }
}
