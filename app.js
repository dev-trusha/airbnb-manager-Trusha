require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const config = require("./config/database");
const exphbs = require("express-handlebars");
const path = require("path");

const app = express();

// Handlebars setup
app.engine('.hbs', exphbs.engine({
  extname: '.hbs',
  defaultLayout: 'main',
  layoutsDir: path.join(__dirname, 'views/layouts'),
  partialsDir: path.join(__dirname, 'views/partials'),
  helpers: require('./helpers/hbs')
}));
app.set('view engine', '.hbs');
app.set('views', path.join(__dirname, 'views'));

// Built-in Express body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB connection to Atlas
mongoose.connect(config.url)
  .then(() => console.log("MongoDB connected to Atlas - AirBnB Database"))
  .catch((err) => console.error("Connection error:", err));

const db = mongoose.connection;
db.on("connected", () => console.log("Mongoose connected to Atlas"));
db.on("error", (err) => console.error("Mongoose error:", err));
db.on("disconnected", () => console.log("Mongoose disconnected"));

// Graceful shutdown
process.on("SIGINT", async () => {
  await db.close();
  console.log("Mongoose disconnected on app termination");
  process.exit(0);
});

// API Routes
const listingRoutes = require("./routes/listings");
app.use("/api/listings", listingRoutes);

// Update the view routes section in app.js:

// View Routes
app.get("/", async (req, res) => {
  try {
    const Listing = require("./models/listing");
    const listings = await Listing.find().limit(6).lean();
    res.render("index", { 
      title: "AirBnB Listings", 
      listings 
    });
  } catch (err) {
    res.render("error", { 
      title: "Error", 
      message: "Failed to load listings" 
    });
  }
});

app.get("/listings", async (req, res) => {
  try {
    const Listing = require("./models/listing");
    const { page = 1, limit = 12, neighbourhood, neighbourhood_group, room_type } = req.query;
    
    const filter = {};
    if (neighbourhood) filter.neighbourhood = new RegExp(neighbourhood, 'i');
    if (neighbourhood_group) filter.neighbourhood_group = new RegExp(neighbourhood_group, 'i');
    if (room_type) filter.room_type = room_type;
    
    const listings = await Listing.find(filter)
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();
    
    res.render("listings", { 
      title: "All Listings", 
      listings,
      currentPage: Number(page),
      hasNextPage: listings.length === Number(limit),
      neighbourhood,
      neighbourhood_group,
      room_type
    });
  } catch (err) {
    res.render("error", { 
      title: "Error", 
      message: "Failed to load listings" 
    });
  }
});

app.get("/listing/:id", async (req, res) => {
  try {
    const Listing = require("./models/listing");
    const listing = await Listing.findOne({ id: req.params.id }).lean();
    if (!listing) {
      return res.render("error", { 
        title: "Not Found", 
        message: "Listing not found" 
      });
    }
    res.render("listing-detail", { 
      title: listing.NAME, 
      listing 
    });
  } catch (err) {
    res.render("error", { 
      title: "Error", 
      message: "Failed to load listing" 
    });
  }
});

app.get("/add-listing", (req, res) => {
  res.render("add-listing", { 
    title: "Add New Listing" 
  });
});

app.post("/add-listing", async (req, res) => {
  try {
    const Listing = require("./models/listing");
    
    // Generate new id
    const lastListing = await Listing.findOne().sort({ id: -1 });
    req.body.id = lastListing ? lastListing.id + 1 : 1000000;
    
    await Listing.create(req.body);
    res.redirect("/listings");
  } catch (err) {
    res.render("error", { 
      title: "Error", 
      message: "Failed to create listing" 
    });
  }
});

//Search and filter listings
app.get("/listings", async (req, res) => {
  try {
    const Listing = require("./models/listing");
    const { page = 1, limit = 12, location, minPrice, maxPrice, bedrooms } = req.query;
    
    const filter = {};
    if (location) filter.location = new RegExp(location, 'i');
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (bedrooms) filter.bedrooms = { $gte: Number(bedrooms) };
    
    const listings = await Listing.find(filter)
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();
    
    res.render("listings", { 
      title: "All Listings", 
      listings,
      currentPage: Number(page),
      hasNextPage: listings.length === Number(limit),
      location,
      minPrice,
      maxPrice,
      bedrooms
    });
  } catch (err) {
    res.render("error", { 
      title: "Error", 
      message: "Failed to load listings" 
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err);

  if (err.name === "ValidationError") {
    return res.status(400).json({
      message: "Validation Error",
      errors: err.errors
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      message: "Invalid ID format"
    });
  }

  res.status(500).json({ message: "Internal Server Error" });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render("error", { 
    title: "Not Found", 
    message: "Page not found" 
  });
});

// Start server
app.listen(config.port, () => {
  console.log(`AirBnB Server running on port ${config.port}`);
});