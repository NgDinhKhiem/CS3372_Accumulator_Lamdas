import { DynamoDBClient, PutItemCommand, DeleteItemCommand, ScanCommand } from '@aws-sdk/client-dynamodb';

const dynamo = new DynamoDBClient({});
const TABLE_NAME = 'MerkleTreeTable';

export const handler = async (event) => {
  const path = event.rawPath || event.path;
  const method = event.requestContext?.http?.method || event.httpMethod;
  let body;

  try {
    if (method === 'POST') {
      body = JSON.parse(event.body);
    }

    // Add a hash
    if (path.endsWith('/add') && method === 'POST') {
      if (!body || !body.hash) {
        return error('Missing hash');
      }

      const cmd = new PutItemCommand({
        TableName: TABLE_NAME,
        Item: {
          pk: { S: body.hash }
        }
      });

      await dynamo.send(cmd);
      return success({ message: 'Hash added' });
    }

    // Remove a hash
    if (path.endsWith('/remove') && method === 'POST') {
      if (!body || !body.hash) {
        return error('Missing hash');
      }

      const cmd = new DeleteItemCommand({
        TableName: TABLE_NAME,
        Key: {
          pk: { S: body.hash }
        }
      });

      await dynamo.send(cmd);
      return success({ message: 'Hash removed' });
    }

    // Return all hashes, sorted
    if (path.endsWith('/list') && method === 'GET') {
      const cmd = new ScanCommand({
        TableName: TABLE_NAME,
        ProjectionExpression: 'pk'
      });

      const result = await dynamo.send(cmd);
      const hashes = (result.Items || []).map(item => item.pk.S).sort();
      return success({ hashes });
    }

    return error('Invalid route or method', 404);
  } catch (err) {
    console.error(err);
    return error('Internal Server Error', 500);
  }
};

const success = (data) => ({
  statusCode: 200,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data)
});

const error = (msg, statusCode = 400) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ error: msg })
});
