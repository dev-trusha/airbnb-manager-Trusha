const Listing = require("../models/listing");

// GET ALL listings with filtering, sorting, pagination
exports.getAll = async (req, res, next) => {
  try {
    const { 
      minPrice, 
      maxPrice, 
      neighbourhood,
      neighbourhood_group,
      room_type,
      property_type,
      sortBy = "id", 
      page = 1, 
      limit = 10 
    } = req.query;

    const filter = {};

    // Price filtering (extract numeric value from price string)
    if (minPrice || maxPrice) {
      filter.$expr = {};
      if (minPrice && maxPrice) {
        filter.$expr.$and = [
          { $gte: [{ $toDouble: { $replaceOne: { input: "$price", find: "$", replacement: "" } } }, Number(minPrice)] },
          { $lte: [{ $toDouble: { $replaceOne: { input: "$price", find: "$", replacement: "" } } }, Number(maxPrice)] }
        ];
      } else if (minPrice) {
        filter.$expr.$gte = [{ $toDouble: { $replaceOne: { input: "$price", find: "$", replacement: "" } } }, Number(minPrice)];
      } else if (maxPrice) {
        filter.$expr.$lte = [{ $toDouble: { $replaceOne: { input: "$price", find: "$", replacement: "" } } }, Number(maxPrice)];
      }
    }

    // Location filtering
    if (neighbourhood) filter.neighbourhood = new RegExp(neighbourhood, 'i');
    if (neighbourhood_group) filter.neighbourhood_group = new RegExp(neighbourhood_group, 'i');
    
    // Room type filtering
    if (room_type) filter.room_type = room_type;
    
    // Property type filtering
    if (property_type) filter.property_type = property_type;

    const listings = await Listing.find(filter)
      .sort(sortBy)
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();

    res.status(200).json({ 
      page: Number(page), 
      limit: Number(limit), 
      count: listings.length, 
      data: listings 
    });
  } catch (err) {
    next(err);
  }
};

// GET ONE listing by id (your custom id, not _id)
exports.getOne = async (req, res, next) => {
  try {
    const listing = await Listing.findOne({ id: req.params.id }).lean();
    if (!listing) return res.status(404).json({ message: "Listing not found" });
    res.json(listing);
  } catch (err) {
    next(err);
  }
};

// CREATE new listing
exports.create = async (req, res, next) => {
  try {
    // Generate a new id if not provided
    if (!req.body.id) {
      const lastListing = await Listing.findOne().sort({ id: -1 });
      req.body.id = lastListing ? lastListing.id + 1 : 1000000;
    }
    
    const listing = await Listing.create(req.body);
    res.status(201).json(listing);
  } catch (err) {
    next(err);
  }
};

// UPDATE listing by id
exports.update = async (req, res, next) => {
  try {
    const listing = await Listing.findOneAndUpdate(
      { id: req.params.id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!listing) return res.status(404).json({ message: "Listing not found" });
    res.json(listing);
  } catch (err) {
    next(err);
  }
};

// DELETE listing by id
exports.remove = async (req, res, next) => {
  try {
    const listing = await Listing.findOneAndDelete({ id: req.params.id });
    if (!listing) return res.status(404).json({ message: "Listing not found" });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};