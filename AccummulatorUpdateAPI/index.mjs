import { DynamoDBClient, PutItemCommand, ScanCommand } from "@aws-sdk/client-dynamodb";
const db = new DynamoDBClient({ region: "ap-southeast-2" });

export const handler = async (event) => {
  try {
    // Parse body if coming from HTTP request
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
    const { epoch, alpha, delta } = body;

    if (!epoch || !alpha || !delta) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Missing 'alpha', 'delta', or 'epoch'" }),
      };
    }

    const scanResp = await db.send(new ScanCommand({
      TableName: "CS3372_Accumulator",
      FilterExpression: "#ep = :e",
      ExpressionAttributeNames: { "#ep": "epoch" },
      ExpressionAttributeValues: { ":e": { S: epoch } },
    }));

    const update_index = scanResp.Items?.length || 0;

    await db.send(new PutItemCommand({
      TableName: "CS3372_Accumulator",
      Item: {
        epoch: { S: epoch },
        update_index: { N: update_index.toString() },
        alpha: { S: alpha },
        delta: { S: delta }
      },
    }));

    return {
      statusCode: 200,
      body: JSON.stringify({ message: "Update stored", epoch, update_index }),
    };

  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Internal server error", error: err.message }),
    };
  }
};
