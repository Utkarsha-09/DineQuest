const mongoose = require("mongoose");
const Partner = require("../models/Partner");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");

// Helper to escape user input for safe RegExp queries
const escapeRegex = (string) => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// ======================================================
// GET ADMIN PROFILE
// ======================================================
const getAdminProfile = async (req, res, next) => {
  try {
    const admin = await User.findById(req.user._id).select(
      "name email role city username publicId createdAt"
    );

    if (!admin) {
      return res.status(404).json({
        message: "Admin user not found",
      });
    }

    res.status(200).json({
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        city: admin.city,
        username: admin.username,
        publicId: admin.publicId,
        createdAt: admin.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// GET DASHBOARD STATS
// ======================================================
const getAdminStats = async (req, res, next) => {
  try {
    const [
      pendingPartners,
      approvedPartners,
      rejectedPartners,
      suspendedPartners,
      totalPartners,
      totalUsers,
      totalAdmins,
      recentAuditCount,
    ] = await Promise.all([
      Partner.countDocuments({ status: "PENDING" }),
      Partner.countDocuments({ status: "APPROVED" }),
      Partner.countDocuments({ status: "REJECTED" }),
      Partner.countDocuments({ status: "SUSPENDED" }),
      Partner.countDocuments(),
      User.countDocuments({ role: "USER" }),
      User.countDocuments({ role: "ADMIN" }),
      AuditLog.countDocuments(),
    ]);

    res.status(200).json({
      stats: {
        partners: {
          pending: pendingPartners,
          approved: approvedPartners,
          rejected: rejectedPartners,
          suspended: suspendedPartners,
          total: totalPartners,
        },
        users: {
          explorers: totalUsers,
          admins: totalAdmins,
          total: totalUsers + totalAdmins,
        },
        auditLogs: {
          totalActions: recentAuditCount,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// LIST PARTNERS (WITH FILTERING & PAGINATION)
// ======================================================
const listPartners = async (req, res, next) => {
  try {
    const {
      status,
      category,
      search,
      sort = "newest",
      page = 1,
      limit = 20,
    } = req.query;

    const query = {};

    // 1. Status filter
    if (status && status !== "ALL") {
      const allowedStatuses = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"];
      const upperStatus = status.toUpperCase().trim();
      if (allowedStatuses.includes(upperStatus)) {
        query.status = upperStatus;
      }
    }

    // 2. Category filter
    if (category && category !== "ALL") {
      query.category = category.trim();
    }

    // 3. Text search
    if (search && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), "i");
      query.$or = [
        { businessName: searchRegex },
        { ownerName: searchRegex },
        { email: searchRegex },
        { city: searchRegex },
      ];
    }

    // 4. Safe sorting
    let sortOptions = { createdAt: -1 };
    if (sort === "oldest") {
      sortOptions = { createdAt: 1 };
    } else if (sort === "name_asc") {
      sortOptions = { businessName: 1 };
    } else if (sort === "name_desc") {
      sortOptions = { businessName: -1 };
    }

    // 5. Pagination
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [partners, total] = await Promise.all([
      Partner.find(query)
        .select("-password -__v")
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Partner.countDocuments(query),
    ]);

    res.status(200).json({
      partners: partners.map((p) => ({
        id: p._id,
        businessName: p.businessName,
        ownerName: p.ownerName,
        email: p.email,
        phone: p.phone,
        category: p.category,
        description: p.description,
        address: p.address,
        city: p.city,
        latitude: p.latitude,
        longitude: p.longitude,
        status: p.status,
        isActive: p.isActive,
        isVerified: p.isVerified,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      })),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// GET PARTNER DETAILS
// ======================================================
const getPartnerDetails = async (req, res, next) => {
  try {
    const { identifier } = req.params;

    if (!mongoose.Types.ObjectId.isValid(identifier)) {
      return res.status(400).json({
        message: "Invalid partner identifier format",
      });
    }

    const partner = await Partner.findById(identifier).select(
      "-password -__v"
    );

    if (!partner) {
      return res.status(404).json({
        message: "Partner not found",
      });
    }

    // Retrieve recent administrative audit events for this establishment
    const auditLogs = await AuditLog.find({ partnerId: partner._id })
      .sort({ timestamp: -1 })
      .limit(20)
      .lean();

    res.status(200).json({
      partner: {
        id: partner._id,
        businessName: partner.businessName,
        ownerName: partner.ownerName,
        email: partner.email,
        phone: partner.phone,
        category: partner.category,
        description: partner.description,
        address: partner.address,
        city: partner.city,
        latitude: partner.latitude,
        longitude: partner.longitude,
        status: partner.status,
        isActive: partner.isActive,
        isVerified: partner.isVerified,
        createdAt: partner.createdAt,
        updatedAt: partner.updatedAt,
      },
      auditLogs: auditLogs.map((log) => ({
        id: log._id,
        action: log.action,
        adminEmail: log.adminEmail,
        previousStatus: log.previousStatus,
        newStatus: log.newStatus,
        reason: log.reason,
        timestamp: log.timestamp,
      })),
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// APPROVE PARTNER
// ======================================================
const approvePartner = async (req, res, next) => {
  try {
    const { identifier } = req.params;
    const { reason = "" } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(identifier)) {
      return res.status(400).json({
        message: "Invalid partner identifier format",
      });
    }

    const partner = await Partner.findById(identifier);

    if (!partner) {
      return res.status(404).json({
        message: "Partner not found",
      });
    }

    // State machine check: cannot approve an already approved partner
    if (partner.status === "APPROVED" && partner.isActive) {
      return res.status(400).json({
        message: "Partner is already approved and active",
      });
    }

    const previousStatus = partner.status;

    // Set approval status and activate partner; preserve existing isVerified flag
    partner.status = "APPROVED";
    partner.isActive = true;
    await partner.save();

    // Record audit log
    await AuditLog.create({
      adminId: req.user._id,
      adminEmail: req.user.email,
      partnerId: partner._id,
      partnerBusiness: partner.businessName,
      action: "APPROVE",
      previousStatus,
      newStatus: "APPROVED",
      reason: reason.trim(),
      ip: req.ip || req.connection?.remoteAddress || "",
    });

    res.status(200).json({
      message: `Partner "${partner.businessName}" approved successfully`,
      partner: {
        id: partner._id,
        businessName: partner.businessName,
        email: partner.email,
        status: partner.status,
        isActive: partner.isActive,
        isVerified: partner.isVerified,
        updatedAt: partner.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// REJECT PARTNER
// ======================================================
const rejectPartner = async (req, res, next) => {
  try {
    const { identifier } = req.params;
    const { reason = "" } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(identifier)) {
      return res.status(400).json({
        message: "Invalid partner identifier format",
      });
    }

    const partner = await Partner.findById(identifier);

    if (!partner) {
      return res.status(404).json({
        message: "Partner not found",
      });
    }

    // State machine check: can only reject PENDING applications
    if (partner.status === "REJECTED") {
      return res.status(400).json({
        message: "Partner application is already rejected",
      });
    }

    if (partner.status === "APPROVED" || partner.status === "SUSPENDED") {
      return res.status(400).json({
        message:
          "Cannot reject an active or suspended partner. Use suspend instead.",
      });
    }

    const previousStatus = partner.status;

    partner.status = "REJECTED";
    partner.isActive = false;
    partner.isVerified = false;
    await partner.save();

    // Record audit log
    await AuditLog.create({
      adminId: req.user._id,
      adminEmail: req.user.email,
      partnerId: partner._id,
      partnerBusiness: partner.businessName,
      action: "REJECT",
      previousStatus,
      newStatus: "REJECTED",
      reason: reason.trim(),
      ip: req.ip || req.connection?.remoteAddress || "",
    });

    res.status(200).json({
      message: `Partner application for "${partner.businessName}" has been rejected`,
      partner: {
        id: partner._id,
        businessName: partner.businessName,
        email: partner.email,
        status: partner.status,
        isActive: partner.isActive,
        isVerified: partner.isVerified,
        updatedAt: partner.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// SUSPEND PARTNER
// ======================================================
const suspendPartner = async (req, res, next) => {
  try {
    const { identifier } = req.params;
    const { reason = "" } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(identifier)) {
      return res.status(400).json({
        message: "Invalid partner identifier format",
      });
    }

    const partner = await Partner.findById(identifier);

    if (!partner) {
      return res.status(404).json({
        message: "Partner not found",
      });
    }

    // State machine check: can only suspend currently APPROVED partners
    if (partner.status === "SUSPENDED") {
      return res.status(400).json({
        message: "Partner is already suspended",
      });
    }

    if (partner.status !== "APPROVED") {
      return res.status(400).json({
        message: "Cannot suspend a partner that is not currently approved",
      });
    }

    const previousStatus = partner.status;

    partner.status = "SUSPENDED";
    partner.isActive = false;
    await partner.save();

    // Record audit log
    await AuditLog.create({
      adminId: req.user._id,
      adminEmail: req.user.email,
      partnerId: partner._id,
      partnerBusiness: partner.businessName,
      action: "SUSPEND",
      previousStatus,
      newStatus: "SUSPENDED",
      reason: reason.trim(),
      ip: req.ip || req.connection?.remoteAddress || "",
    });

    res.status(200).json({
      message: `Partner "${partner.businessName}" has been suspended`,
      partner: {
        id: partner._id,
        businessName: partner.businessName,
        email: partner.email,
        status: partner.status,
        isActive: partner.isActive,
        isVerified: partner.isVerified,
        updatedAt: partner.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// REACTIVATE PARTNER
// ======================================================
const reactivatePartner = async (req, res, next) => {
  try {
    const { identifier } = req.params;
    const { reason = "" } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(identifier)) {
      return res.status(400).json({
        message: "Invalid partner identifier format",
      });
    }

    const partner = await Partner.findById(identifier);

    if (!partner) {
      return res.status(404).json({
        message: "Partner not found",
      });
    }

    // State machine check: can only reactivate SUSPENDED partners
    if (partner.status === "APPROVED" && partner.isActive) {
      return res.status(400).json({
        message: "Partner is already active and approved",
      });
    }

    if (partner.status === "PENDING") {
      return res.status(400).json({
        message:
          "Partner is pending initial review. Use approve instead to activate.",
      });
    }

    const previousStatus = partner.status;

    partner.status = "APPROVED";
    partner.isActive = true;
    // preserve existing isVerified flag
    await partner.save();

    // Record audit log
    await AuditLog.create({
      adminId: req.user._id,
      adminEmail: req.user.email,
      partnerId: partner._id,
      partnerBusiness: partner.businessName,
      action: "REACTIVATE",
      previousStatus,
      newStatus: "APPROVED",
      reason: reason.trim(),
      ip: req.ip || req.connection?.remoteAddress || "",
    });

    res.status(200).json({
      message: `Partner "${partner.businessName}" has been reactivated successfully`,
      partner: {
        id: partner._id,
        businessName: partner.businessName,
        email: partner.email,
        status: partner.status,
        isActive: partner.isActive,
        isVerified: partner.isVerified,
        updatedAt: partner.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminProfile,
  getAdminStats,
  listPartners,
  getPartnerDetails,
  approvePartner,
  rejectPartner,
  suspendPartner,
  reactivatePartner,
};
