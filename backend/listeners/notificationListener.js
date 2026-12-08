const parcelEvents = require('../events/parcelEvents');

function registerNotificationListeners() {
  parcelEvents.on('parcel-booked', async (payload) => {
    const startTs = new Date().toISOString();
    console.log(
      `[NOTIFY] start | ${startTs} | trackingId=${payload.trackingId} | destination=${payload.destinationCity} | email=${payload.email}`
    );

    try {
      // Simulate external SMS gateway taking 2 seconds without blocking HTTP 201 response
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const doneTs = new Date().toISOString();
      console.log(
        `[NOTIFY] done  | ${doneTs} | trackingId=${payload.trackingId} | SMS dispatched for ${payload.email}`
      );
    } catch (error) {
      const errTs = new Date().toISOString();
      console.error(`[NOTIFY] error | ${errTs} | trackingId=${payload.trackingId} | ${error.message}`);
    }
  });
}

module.exports = registerNotificationListeners;

