const { MongoClient } = require('mongodb');

// MongoDB connection URI - using the default URI if environment variable is not set
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/webapp1';

async function listPurchaseOrders() {
  let client;
  try {
    client = await MongoClient.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const db = client.db();
    
    // Find the 5 most recent purchase orders
    const pos = await db.collection('purchaseOrders')
      .find({})
      .sort({ poDate: -1 })
      .limit(5)
      .toArray();

    if (pos.length > 0) {
      console.log('Recent Purchase Orders:');
      pos.forEach(po => {
        console.log({
          _id: po._id.toString(),
          poNo: po.poNo,
          poDate: po.poDate,
          vendorName: po.vendorName,
          status: po.status
        });
      });
    } else {
      console.log('No purchase orders found in the database');
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    if (client) {
      await client.close();
      console.log('Disconnected from MongoDB');
    }
  }
}

listPurchaseOrders(); 