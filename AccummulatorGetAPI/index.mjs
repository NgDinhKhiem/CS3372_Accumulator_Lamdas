import { DynamoDBClient, ScanCommand } from "@aws-sdk/client-dynamodb";
const db = new DynamoDBClient({ region: "ap-southeast-2" });

export const handler = async (event) => {
  try {
    // Support both direct event or HTTP requests via Function URL
    let epoch = null;

    if (event.queryStringParameters && event.queryStringParameters.epoch) {
      epoch = event.queryStringParameters.epoch;
    } else if (event.body) {
      const body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
      epoch = body.epoch;
    } else if (event.epoch) {
      epoch = event.epoch;
    }

    if (!epoch) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Missing 'epoch'" }),
      };
    }

    const scanResp = await db.send(new ScanCommand({
      TableName: "CS3372_Accumulator",
      FilterExpression: "#ep = :e",
      ExpressionAttributeNames: { "#ep": "epoch" },
      ExpressionAttributeValues: { ":e": { S: epoch } },
    }));

    const updates = (scanResp.Items || [])
      .sort((a, b) => Number(a.update_index.N) - Number(b.update_index.N));

    const latest = updates.at(-1);

    if (!latest) {
      return {
        statusCode: 404,
        body: JSON.stringify({ message: `No updates found for epoch '${epoch}'` }),
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        epoch,
        alpha: latest.alpha.S,
        delta: latest.delta.S,
      }),
    };

  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Internal server error", error: err.message }),
    };
  }
};
