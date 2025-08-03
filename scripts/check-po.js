const { MongoClient, ObjectId } = require('mongodb');

// MongoDB connection URI - using the default URI if environment variable is not set
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/webapp1';

async function checkPurchaseOrder() {
  let client;
  try {
    console.log('Attempting to connect to MongoDB at:', MONGODB_URI);
    client = await MongoClient.connect(MONGODB_URI);
    console.log('Successfully connected to MongoDB');

    const db = client.db();
    const poId = '68317e2080a15bf6629a7340';

    console.log('Checking purchase order with ID:', poId);

    // Check if the ID is a valid ObjectId
    if (!ObjectId.isValid(poId)) {
      console.error('Invalid ObjectId format');
      return;
    }

    // Find the purchase order
    const po = await db.collection('purchaseorders').findOne({ 
      _id: new ObjectId(poId) 
    });

    if (po) {
      console.log('Purchase Order found:', {
        _id: po._id.toString(),
        poNo: po.poNo,
        poDate: po.poDate,
        vendorName: po.vendorName,
        status: po.status,
        // Log full document for debugging
        fullDocument: po
      });

      // Check related collections
      console.log('\nChecking related records:');
      
      // Check payments
      const payments = await db.collection('payments')
        .find({ purchaseOrderId: new ObjectId(poId) })
        .toArray();
      console.log('Related payments:', payments.length);

      // Check dispatches
      const dispatches = await db.collection('materialdispatches')
        .find({ purchaseOrder: new ObjectId(poId) })
        .toArray();
      console.log('Related dispatches:', dispatches.length);

    } else {
      console.log('Purchase Order not found with ID:', poId);
      
      // Try to find any purchase order to verify the collection is working
      const samplePO = await db.collection('purchaseorders').findOne({});
      if (samplePO) {
        console.log('\nFound a sample purchase order with ID:', samplePO._id.toString());
        console.log('Sample PO details:', {
          poNo: samplePO.poNo,
          poDate: samplePO.poDate,
          vendorName: samplePO.vendorName,
          status: samplePO.status
        });
      } else {
        console.log('The purchaseorders collection appears to be empty.');
      }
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

checkPurchaseOrder(); 