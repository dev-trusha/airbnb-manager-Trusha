const mongoose = require("mongoose");

const ListingSchema = new mongoose.Schema(
  {
    id: { 
       type: Number,
      required: true,
      unique: true
    },
    NAME: String,
    "host id": String,
    "host_identity_verified": String,
    "host name": String,
    "neighbourhood group": String,
    neighbourhood: String,
    lat: String,
    long: String,
    country: String,
    "country code": String,
    instant_bookable: String,
    cancellation_policy: String,
    "room type": String,
    "Construction year": String,
    price: String,
    "service fee": String,
    "minimum nights": String,
    "number of reviews": String,
    "last review": String,
    "reviews per month": String,
    "review rate number": String,
    "calculated host listings count": String,
    "availability 365": String,
    house_rules: String,
    license: String,
    property_type: String,
    thumbnail: String,
    images: [String],
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    collection: "listings",
    strict: false,
    timestamps: true
  }
);

module.exports = mongoose.model("Listing", ListingSchema);