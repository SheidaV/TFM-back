import dataSource from '../data-source.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Uso: npm run admin:make -- <email>');
  process.exit(1);
}

await dataSource.initialize();
const [rows] = await dataSource.query(
  'UPDATE users SET is_admin = true, is_blocked = false WHERE email = $1 RETURNING alias',
  [email],
);
await dataSource.destroy();

if (rows.length === 0) {
  console.error(`No existe ningún usuario con el correo ${email}`);
  process.exit(1);
}
console.log(`${rows[0].alias} ya es administrador`);
