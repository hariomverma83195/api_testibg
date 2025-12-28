const express = require("express");
const app = express();

app.use(express.json());

/* =====================================================
   CONSTANTS & HARDCODED CONFIG
===================================================== */
const PORT = 3000;

const HARDCODED_USER = {
  id: 1,
  name: "Anirudh",
  email: "anirudh@test.com",
  password: "test@12345",
  role: "admin",
};

const HARDCODED_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJrZXkiOiJ2YWx1ZSIsImtleTIiOiJ2YWx1ZTIiLCJpYXQiOjE2MzQxNzgxMTB9.vnXM0oxw05QH1Vs6RsvYp6LaEqFFqZ-NExQMXBgP7Mk";

/* =====================================================
   IN-MEMORY DATA STORE (NO DB)
===================================================== */
let products = [];
let productIdCounter = 100;

/* =====================================================
   RESPONSE HELPERS
===================================================== */
const successResponse = (res, message, data = null, status = 200) => {
  return res.status(status).json({
    success: true,
    message,
    data,
  });
};

const errorResponse = (res, message, status = 400, errors = null) => {
  return res.status(status).json({
    success: false,
    message,
    errors,
  });
};

/* =====================================================
   AUTH MIDDLEWARE
===================================================== */
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];

  if (!authHeader) {
    return errorResponse(res, "Authorization header missing", 401);
  }

  const token = authHeader.split(" ")[1];

  if (!token) {
    return errorResponse(res, "Bearer token missing", 401);
  }

  if (token !== HARDCODED_TOKEN) {
    return errorResponse(res, "Invalid or expired token", 403);
  }

  req.user = HARDCODED_USER;
  next();
};


// =================== Strucutres :- URLS

/* =====================================================
   API REGISTRY (DISCOVERY PURPOSE ONLY)
===================================================== */
const apiRegistry = [
  {
    method: "POST",
    path: "/login",
    accept: "application/json",
    auth: false,
    description: "User login"
  },
  {
    method: "POST",
    path: "/products",
    accept: "application/json",
    auth: true,
    description: "Create product"
  },
  {
    method: "GET",
    path: "/products",
    accept: "application/json",
    auth: true,
    description: "List all products"
  },
  {
    method: "GET",
    path: "/products/:id",
    accept: "application/json",
    auth: true,
    description: "Get single product"
  },
  {
    method: "PUT",
    path: "/products/:id",
    accept: "application/json",
    auth: true,
    description: "Update product (partial)"
  },
  {
    method: "DELETE",
    path: "/products/:id",
    accept: "application/json",
    auth: true,
    description: "Soft delete product"
  }
];


// API STRUCTURE


/* =====================================================
   API JSON STRUCTURES (LEARNING PURPOSE)
===================================================== */
const getApiStructures = () => {
  return {
    auth: {
      login: {
        url: "/login",
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body_structure: {
          email: "string (required)",
          password: "string (required)",
          device: "string (optional)",
          remember_me: "boolean (optional)"
        },
        should_not_send: [
          "token",
          "role",
          "user_id",
          "permissions",
          "expires_in"
        ],
        notes: [
          "Token is returned by server",
          "Client should never generate token",
          "Credentials are validated server-side"
        ]
      }
    },

    products: {
      create: {
        url: "/products",
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: "Bearer <token>"
        },
        body_structure: {
          title: "string (required)",
          slug: "string (required)",
          description: "string (required)",
          short_description: "string | null",

          price: "number (required)",
          discount_price: "number | null",
          currency: "string (default INR)",

          sku: "string (required)",
          barcode: "string | null",
          quantity: "number",

          is_active: "boolean",
          is_featured: "boolean",

          category: "object | null",
          images: "array",
          dimensions: "object | null",
          meta: "object | null"
        },
        should_not_send: [
          "id",
          "status",
          "created_at",
          "updated_at",
          "archived_at",
          "final_price",
          "created_by"
        ],
        notes: [
          "Server generates ID and timestamps",
          "Null means explicitly empty",
          "Missing field means no default override"
        ]
      },

      list: {
        url: "/products",
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: "Bearer <token>"
        },
        query_params: {
          page: "number (optional)",
          limit: "number (optional)"
        },
        notes: [
          "GET request must not have body",
          "Pagination is optional"
        ]
      },

      get_one: {
        url: "/products/:id",
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: "Bearer <token>"
        },
        notes: [
          "Product ID must be in URL",
          "Body should not be sent"
        ]
      },

      update: {
        url: "/products/:id",
        method: "PUT",
        headers: {
          Accept: "application/json",
          Authorization: "Bearer <token>"
        },
        body_structure: {
          title: "string (optional)",
          short_description: "string | null",
          price: "number",
          discount_price: "number | null",
          is_active: "boolean",
          is_featured: "boolean"
        },
        should_not_send: [
          "id",
          "sku",
          "currency",
          "created_at",
          "status",
          "archived_at"
        ],
        notes: [
          "Partial update allowed",
          "Null removes existing value",
          "Missing field means unchanged"
        ]
      },

      delete: {
        url: "/products/:id",
        method: "DELETE",
        headers: {
          Accept: "application/json",
          Authorization: "Bearer <token>"
        },
        notes: [
          "Soft delete only",
          "No body should be sent"
        ]
      }
    }
  };
};



/* =====================================================
   LOGIN
===================================================== */
app.post("/login", (req, res) => {
  const { email, password, device = null, remember_me = false } = req.body;

  if (!email || !password) {
    return errorResponse(res, "Email and password are required", 422);
  }

  if (
    email !== HARDCODED_USER.email ||
    password !== HARDCODED_USER.password
  ) {
    return errorResponse(res, "Invalid credentials", 401);
  }

  return successResponse(res, "Authentication successful", {
    access_token: HARDCODED_TOKEN,
    token_type: "Bearer",
    expires_in: null,
    user: {
      id: HARDCODED_USER.id,
      name: HARDCODED_USER.name,
      email: HARDCODED_USER.email,
      phone: null,
      role: HARDCODED_USER.role,
      last_login: new Date().toISOString(),
      device,
      remember_me,
    },
  });
});

// GET STRUCTURE

/* =====================================================
   API DISCOVERY (DJANGO STYLE)
===================================================== */
app.get(["/", "/api"], (req, res) => {
  res.json({
    success: true,
    message: "Available API endpoints",
    note: "This endpoint is for learning / development only",
    endpoints: apiRegistry.map(api => ({
      method: api.method,
      url: api.path,
      headers: {
        Accept: api.accept,
        Authorization: api.auth ? "Bearer <token>" : "Not required"
      },
      description: api.description
    }))
  });
});


/* =====================================================
   API STRUCTURE DISCOVERY
===================================================== */
app.get("/api/structures", (req, res) => {
  return successResponse(
    res,
    "API request structures (learning reference)",
    getApiStructures()
  );
});



/* =====================================================
   CREATE PRODUCT
===================================================== */
app.post("/products", authenticateToken, (req, res) => {
  const {
    title,
    slug,
    description,
    short_description = null,
    price,
    discount_price = null,
    currency = "INR",
    sku,
    barcode = null,
    quantity = 0,
    is_active = true,
    is_featured = false,
    category = null,
    images = [],
    dimensions = null,
    meta = null,
  } = req.body;

  /* ---------- Validation ---------- */
  if (!title || !slug || !price || !sku) {
    return errorResponse(
      res,
      "Validation error",
      422,
      {
        required_fields: ["title", "slug", "price", "sku"],
      }
    );
  }

  if (discount_price && discount_price > price) {
    return errorResponse(
      res,
      "Discount price cannot be greater than price",
      422
    );
  }

  const newProduct = {
    id: ++productIdCounter,
    title,
    slug,
    description,
    short_description,
    pricing: {
      price,
      discount_price,
      currency,
    },
    inventory: {
      sku,
      barcode,
      quantity,
      low_stock_threshold: null,
    },
    flags: {
      is_active,
      is_featured,
    },
    category,
    images,
    dimensions,
    meta,
    status: "published",
    created_at: new Date().toISOString(),
    updated_at: null,
    archived_at: null,
  };

  products.push(newProduct);

  return successResponse(
    res,
    "Product created successfully",
    {
      id: newProduct.id,
      title: newProduct.title,
      slug: newProduct.slug,
      created_at: newProduct.created_at,
    },
    201
  );
});

/* =====================================================
   GET ALL PRODUCTS
===================================================== */
app.get("/products", authenticateToken, (req, res) => {
  return successResponse(res, "Products fetched successfully", products);
});

/* =====================================================
   GET SINGLE PRODUCT
===================================================== */
app.get("/products/:id", authenticateToken, (req, res) => {
  const id = parseInt(req.params.id);

  if (isNaN(id)) {
    return errorResponse(res, "Invalid product ID", 400);
  }

  const product = products.find((p) => p.id === id && !p.archived_at);

  if (!product) {
    return errorResponse(res, "Product not found", 404);
  }

  return successResponse(res, "Product fetched successfully", product);
});

/* =====================================================
   UPDATE PRODUCT (PARTIAL)
===================================================== */
app.put("/products/:id", authenticateToken, (req, res) => {
  const id = parseInt(req.params.id);

  const product = products.find((p) => p.id === id && !p.archived_at);

  if (!product) {
    return errorResponse(res, "Product not found", 404);
  }

  /* ---------- Partial Updates ---------- */
  Object.keys(req.body).forEach((key) => {
    if (key in product) {
      product[key] = req.body[key];
    }
  });

  product.updated_at = new Date().toISOString();

  return successResponse(res, "Product updated successfully", {
    id: product.id,
    updated_at: product.updated_at,
  });
});

/* =====================================================
   DELETE PRODUCT (SOFT DELETE)
===================================================== */
app.delete("/products/:id", authenticateToken, (req, res) => {
  const id = parseInt(req.params.id);

  const product = products.find((p) => p.id === id);

  if (!product) {
    return errorResponse(res, "Product not found", 404);
  }

  if (product.archived_at) {
    return errorResponse(res, "Product already archived", 409);
  }

  product.archived_at = new Date().toISOString();
  product.status = "archived";

  return successResponse(res, "Product archived successfully", {
    id: product.id,
    archived_at: product.archived_at,
  });
});

/* =====================================================
   GLOBAL ERROR HANDLER
===================================================== */
app.use((err, req, res, next) => {
  console.error("Unhandled Error:", err);

  return errorResponse(
    res,
    "Internal server error",
    500
  );
});

/* =====================================================
   SERVER START
===================================================== */
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
