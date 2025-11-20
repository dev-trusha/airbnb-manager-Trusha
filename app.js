require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const exphbs = require("express-handlebars");
const path = require("path");

const app = express();

// Handlebars configuration
app.engine('.hbs', exphbs.engine({
  extname: '.hbs',
  defaultLayout: 'main',
  layoutsDir: path.join(__dirname, 'views/layouts'),
  partialsDir: path.join(__dirname, 'views/partials'),
  helpers: require('./helpers/hbs')
}));
app.set('view engine', '.hbs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB Connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected to Atlas');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

connectDB();

// Database connection events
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

// =============================================================================
// VIEW ROUTES WITH ITES315 STYLING
// =============================================================================

// Home route with stats (Dashboard)
app.get("/", async (req, res) => {
  try {
    const Listing = require("./models/listing");
    const listings = await Listing.find().limit(10).lean();
    
    // Calculate stats
    const totalListings = await Listing.countDocuments();
    const uniqueHosts = await Listing.distinct('host_name').then(hosts => hosts.length);
    
    // Calculate average price
    const sampleListings = await Listing.find().limit(100).lean();
    const totalPrice = sampleListings.reduce((sum, listing) => {
      const price = parseFloat(listing.price?.replace(/[$,]/g, '')) || 0;
      return sum + price;
    }, 0);
    const averagePrice = (totalPrice / Math.max(sampleListings.length, 1)).toFixed(2);
    
    // Calculate total reviews
    const totalReviewsResult = await Listing.aggregate([
      { $group: { _id: null, total: { $sum: "$number_of_reviews" } } }
    ]);
    const totalReviews = totalReviewsResult[0]?.total || 0;

    res.render("home", { 
      title: "Dashboard",
      activeTab: 'home',
      listings,
      stats: {
        totalListings,
        averagePrice: `$${averagePrice}`,
        totalReviews,
        uniqueHosts
      }
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.render("error", { 
      title: "Error", 
      activeTab: 'home',
      message: "Failed to load dashboard" 
    });
  }
});

// All Listings route
app.get("/listings", async (req, res) => {
  try {
    const Listing = require("./models/listing");
    const { page = 1, limit = 12, neighbourhood, room_type } = req.query;
    
    const filter = {};
    if (neighbourhood) filter.neighbourhood = new RegExp(neighbourhood, 'i');
    if (room_type) filter.room_type = room_type;
    
    const listings = await Listing.find(filter)
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();
    
    res.render("listings", { 
      title: "All Listings", 
      activeTab: 'listings',
      listings,
      currentPage: Number(page),
      hasNextPage: listings.length === Number(limit),
      neighbourhood,
      room_type
    });
  } catch (err) {
    console.error('Listings error:', err);
    res.render("error", { 
      title: "Error", 
      activeTab: 'listings',
      message: "Failed to load listings" 
    });
  }
});

// Search by ID route
app.get("/search-id", async (req, res) => {
  try {
    const Listing = require("./models/listing");
    const { id } = req.query;
    let listing = null;

    if (id) {
      listing = await Listing.findOne({ id: parseInt(id) }).lean();
    }

    res.render("search-id", {
      title: "Search by ID",
      activeTab: 'search-id',
      listing,
      searchId: id
    });
  } catch (err) {
    console.error('Search by ID error:', err);
    res.render("error", {
      title: "Error",
      activeTab: 'search-id',
      message: "Search failed"
    });
  }
});

// Search by Type route
app.get("/search-type", async (req, res) => {
  try {
    const Listing = require("./models/listing");
    const { room_type } = req.query;
    let listings = [];

    if (room_type) {
      listings = await Listing.find({ room_type }).limit(50).lean();
    }

    res.render("search-type", {
      title: "Search by Type",
      activeTab: 'search-type',
      listings,
      roomType: room_type
    });
  } catch (err) {
    console.error('Search by type error:', err);
    res.render("error", {
      title: "Error",
      activeTab: 'search-type',
      message: "Search failed"
    });
  }
});

// Add Listing form route
app.get("/add-listing", (req, res) => {
  res.render("add-listing", { 
    title: "Add New Listing",
    activeTab: 'add'
  });
});

// Create Listing route
app.post("/add-listing", async (req, res) => {
  try {
    const Listing = require("./models/listing");
    
    // Generate new id if not provided
    if (!req.body.id) {
      const lastListing = await Listing.findOne().sort({ id: -1 });
      req.body.id = lastListing ? lastListing.id + 1 : 1000000;
    }
    
    // Set default values if not provided
    if (!req.body.number_of_reviews) req.body.number_of_reviews = 0;
    if (!req.body.review_rate_number) req.body.review_rate_number = 5;
    if (!req.body.availability_365) req.body.availability_365 = 365;
    if (!req.body.minimum_nights) req.body.minimum_nights = 1;
    
    await Listing.create(req.body);
    res.redirect("/listings");
  } catch (err) {
    console.error('Create listing error:', err);
    res.render("error", { 
      title: "Error", 
      activeTab: 'add',
      message: "Failed to create listing" 
    });
  }
});

// Listing Detail route
app.get("/listing/:id", async (req, res) => {
  try {
    const Listing = require("./models/listing");
    const listing = await Listing.findOne({ id: parseInt(req.params.id) }).lean();
    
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
    console.error('Listing detail error:', err);
    res.render("error", { 
      title: "Error", 
      message: "Failed to load listing" 
    });
  }
});

// API Documentation route
app.get("/api-docs", (req, res) => {
  res.render("api-docs", {
    title: "API Documentation",
    activeTab: 'api',
    baseUrl: `${req.protocol}://${req.get('host')}`
  });
});

// =============================================================================
// ERROR HANDLING MIDDLEWARE
// =============================================================================

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).render("error", { 
    title: "Not Found", 
    message: "Page not found" 
  });
});

// Global error handling middleware
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);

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

  if (req.accepts('html')) {
    res.status(500).render("error", { 
      title: "Error", 
      message: "Internal Server Error" 
    });
  } else {
    res.status(500).json({ message: "Internal Server Error" });
  }
});

// =============================================================================
// SERVER STARTUP
// =============================================================================

const PORT = process.env.PORT || 8000;

// Only listen locally, not in Vercel (for compatibility)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`=================================`);
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📊 AirBnB Manager - ITES315 Style`);
    console.log(`🌐 http://localhost:${PORT}`);
    console.log(`=================================`);
  });
}

// Export for Vercel
module.exports = app;