/**
 * Utilitário de configuração — execute uma única vez para obter os IDs do Trello.
 *
 * Uso:
 *   TRELLO_API_KEY=xxx TRELLO_TOKEN=xxx node src/utils/trelloSetup.js
 */
import axios from 'axios';

const key   = process.env.TRELLO_API_KEY;
const token = process.env.TRELLO_TOKEN;

if (!key || !token) {
  console.error('❌ Defina TRELLO_API_KEY e TRELLO_TOKEN como variáveis de ambiente.');
  process.exit(1);
}

console.log('\n🔍 Buscando boards acessíveis...\n');

const { data: boards } = await axios.get(
  'https://api.trello.com/1/members/me/boards',
  { params: { key, token, fields: 'name,id' } }
);

for (const board of boards) {
  console.log(`📋 Board: "${board.name}"  →  ID: ${board.id}`);

  const { data: lists } = await axios.get(
    `https://api.trello.com/1/boards/${board.id}/lists`,
    { params: { key, token, fields: 'name,id' } }
  );

  for (const list of lists) {
    console.log(`   └─ Lista: "${list.name}"  →  ID: ${list.id}`);
  }
  console.log('');
}

console.log('✅ Copie os IDs acima para o seu arquivo .env\n');
