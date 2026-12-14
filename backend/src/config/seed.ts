import bcrypt from 'bcryptjs';

import { OrganizationModel } from '../models/Organization';
import { ProductModel } from '../models/Product';
import { UserModel } from '../models/User';

const demoUsers = [
  {
    firstName: 'Demo',
    lastName: 'Admin',
    email: 'admin@marketplace.com',
    password: 'Password123!',
    role: 'admin' as const,
  },
  {
    firstName: 'Demo',
    lastName: 'Buyer',
    email: 'buyer@marketplace.com',
    password: 'Password123!',
    role: 'buyer' as const,
  },
  {
    firstName: 'Demo',
    lastName: 'Vendor',
    email: 'vendor@marketplace.com',
    password: 'Password123!',
    role: 'vendor' as const,
  },
];

const demoProducts = [
  {
    "oldName": "Atlas AI Procurement Suite",
    "name": "HireDesk HR and Payroll",
    "category": "Software",
    "description": "Keep employee records, leave requests and monthly payroll in one place.",
    "tags": [
      "hr",
      "payroll"
    ],
    "price": 24999,
    "inventory": 28,
    "images": [
      "/products/hiredesk-hr-and-payroll.svg"
    ],
    "rating": 4.8,
    "reviewCount": 154
  },
  {
    "oldName": "Northstar Route Optimization",
    "name": "FleetTrail GPS Tracker",
    "category": "Logistics",
    "description": "Live vehicle location, trip history and route alerts for delivery fleets.",
    "tags": [
      "gps",
      "fleet"
    ],
    "price": 6499,
    "inventory": 60,
    "images": [
      "/products/fleettrail-gps-tracker.svg"
    ],
    "rating": 4.7,
    "reviewCount": 126
  },
  {
    "oldName": "SignalOps Automation Cloud",
    "name": "FlowPilot Approvals",
    "category": "Automation",
    "description": "Route purchase and expense approvals automatically, with a clear audit trail.",
    "tags": [
      "workflow",
      "approvals"
    ],
    "price": 18999,
    "inventory": 34,
    "images": [
      "/products/flowpilot-approvals.svg"
    ],
    "rating": 4.9,
    "reviewCount": 211
  },
  {
    "oldName": "Vantage Treasury Dashboard",
    "name": "LedgerLeaf Invoicing",
    "category": "Finance",
    "description": "Create invoices, track who has paid and send reminders for overdue bills.",
    "tags": [
      "invoicing",
      "accounts"
    ],
    "price": 12999,
    "inventory": 40,
    "images": [
      "/products/ledgerleaf-invoicing.svg"
    ],
    "rating": 4.8,
    "reviewCount": 93
  },
  {
    "oldName": "Harbor Supply Intelligence",
    "name": "ReplyRocket Support Desk",
    "category": "Software",
    "description": "A shared inbox that turns customer emails and chats into trackable tickets.",
    "tags": [
      "support",
      "helpdesk"
    ],
    "price": 15999,
    "inventory": 27,
    "images": [
      "/products/replyrocket-support-desk.svg"
    ],
    "rating": 4.6,
    "reviewCount": 88
  },
  {
    "oldName": "MetroDock Warehouse OS",
    "name": "ShelfSense Barcode Scanner",
    "category": "Logistics",
    "description": "Wireless handheld scanner for fast stock counts, picking and dispatch.",
    "tags": [
      "barcode",
      "warehouse"
    ],
    "price": 4999,
    "inventory": 85,
    "images": [
      "/products/shelfsense-barcode-scanner.svg"
    ],
    "rating": 4.7,
    "reviewCount": 118
  },
  {
    "oldName": "Finora Risk Control",
    "name": "SpendGuard Business Cards",
    "category": "Finance",
    "description": "Company cards with spending limits and instant expense records for each team.",
    "tags": [
      "cards",
      "expenses"
    ],
    "price": 9999,
    "inventory": 50,
    "images": [
      "/products/spendguard-business-cards.svg"
    ],
    "rating": 4.9,
    "reviewCount": 104
  },
  {
    "oldName": "PulseFlow Orchestration Hub",
    "name": "PackMate Label Printer",
    "category": "Automation",
    "description": "Thermal printer that produces shipping labels straight from incoming orders.",
    "tags": [
      "printer",
      "shipping"
    ],
    "price": 8499,
    "inventory": 45,
    "images": [
      "/products/packmate-label-printer.svg"
    ],
    "rating": 4.8,
    "reviewCount": 146
  }
];

export const seedDemoUsers = async (): Promise<void> => {
  for (const user of demoUsers) {
    // Never create an admin with a published password on a live site.
    if (user.role === 'admin' && process.env.NODE_ENV === 'production') continue;

    const normalizedEmail = user.email.toLowerCase();
    const existingUser = await UserModel.findOne({ email: normalizedEmail });

    if (existingUser) {
      continue;
    }

    const passwordHash = await bcrypt.hash(user.password, 12);
    await UserModel.create({
      firstName: user.firstName,
      lastName: user.lastName,
      email: normalizedEmail,
      passwordHash,
      role: user.role,
      isActive: true,
    });
  }
};

export const seedDemoProducts = async (): Promise<void> => {
  const vendorUser = await UserModel.findOne({ email: 'vendor@marketplace.com' }).lean();
  if (!vendorUser) {
    return;
  }

  let organization = await OrganizationModel.findOne({ name: 'Northstar Supply Co.' });
  if (!organization) {
    organization = await OrganizationModel.create({
      name: 'Northstar Supply Co.',
      legalName: 'Northstar Supply LLC',
      industry: 'Software',
      status: 'active',
      contactEmail: 'vendor@marketplace.com',
      website: 'https://northstar-supply.com',
    });
  }

  if (!vendorUser.organizationId && organization?._id) {
    await UserModel.findByIdAndUpdate(vendorUser._id, { organizationId: organization._id });
  }

  for (const product of demoProducts) {
    const slug = product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const existingProduct = await ProductModel.findOne({ slug });

    // Rename an earlier demo listing in place, so carts and past orders still point to it.
    const renamed = await ProductModel.updateOne(
      { vendorId: vendorUser._id, name: product.oldName },
      { name: product.name, slug, description: product.description, category: product.category, tags: product.tags, price: product.price, inventory: product.inventory, imageUrl: product.images[0], images: product.images },
    );
    if (renamed.matchedCount > 0) {
      continue;
    }

    if (existingProduct) {
      continue;
    }

    const imageList = Array.isArray(product.images) && product.images.length > 0 ? product.images : [product.images?.[0] ?? ''];

    await ProductModel.create({
      vendorId: vendorUser._id,
      organizationId: organization._id,
      name: product.name,
      slug,
      description: product.description,
      category: product.category,
      tags: product.tags,
      imageUrl: imageList[0],
      images: imageList,
      price: product.price,
      inventory: product.inventory,
      isPublished: true,
      rating: product.rating,
      reviewCount: product.reviewCount,
    });
  }
};
