const Listing = require("../models/listing");

// GET ALL listings
exports.getAll = async (req, res, next) => {
  try {
    const { 
      neighbourhood,
      room_type,
      page = 1, 
      limit = 10 
    } = req.query;

    const filter = {};

    if (neighbourhood) filter.neighbourhood = new RegExp(neighbourhood, 'i');
    if (room_type) filter['room type'] = room_type;

    const listings = await Listing.find(filter)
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

// GET ONE listing by id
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