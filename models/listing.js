const mongoose = require("mongoose");

const ListingSchema = new mongoose.Schema(
  {
    id: {
      type: Number,
      required: true,
      unique: true
    },
    NAME: {
      type: String,
      required: true,
      trim: true
    },
    host_id: {
      type: Number
    },
    host_identity_verified: {
      type: String,
      enum: ["verified", "unconfirmed"]
    },
    host_name: {
      type: String
    },
    neighbourhood_group: {
      type: String
    },
    neighbourhood: {
      type: String
    },
    lat: {
      type: Number
    },
    long: {
      type: Number
    },
    country: {
      type: String
    },
    country_code: {
      type: String
    },
    instant_bookable: {
      type: Boolean
    },
    cancellation_policy: {
      type: String
    },
    room_type: {
      type: String
    },
    Construction_year: {
      type: Number
    },
    price: {
      type: String
    },
    service_fee: {
      type: String
    },
    minimum_nights: {
      type: Number
    },
    number_of_reviews: {
      type: Number
    },
    last_review: {
      type: String
    },
    reviews_per_month: {
      type: Number
    },
    review_rate_number: {
      type: Number
    },
    calculated_host_listings_count: {
      type: Number
    },
    availability_365: {
      type: Number
    },
    house_rules: {
      type: String
    },
    property_type: {
      type: String
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// Create index on id for faster queries
ListingSchema.index({ id: 1 });

module.exports = mongoose.model("Listing", ListingSchema);