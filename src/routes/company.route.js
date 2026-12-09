const express = require("express");
const { validationResult } = require("express-validator");
const {
  CreateCompanyController,
  GetAllCompaniesController,
  GetDetailCompanyController,
  UpdateCompanyController,
  DeleteCompanyController,
} = require("../controllers/company.controller");
const {
  CompanyUUIDParamValidator,
  CreateCompanyValidator,
  UpdateCompanyValidator,
} = require("../validations/company.validation");
const {
  authenticateTokenGuard,
  authenticateTokenRole,
} = require("../middlewares/guard.middleware");

const router = express.Router();

const COMPANY_ADMIN_ROLES = ["SUPERADMIN", "ADMIN"];

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

router.post(
  "/users/company/create",
  authenticateTokenGuard,
  authenticateTokenRole(COMPANY_ADMIN_ROLES),
  CreateCompanyValidator,
  handleValidation,
  CreateCompanyController,
);

router.get(
  "/users/company/get-all",
  authenticateTokenGuard,
  GetAllCompaniesController,
);

router.get(
  "/users/company/detail/:uuid",
  authenticateTokenGuard,
  CompanyUUIDParamValidator,
  handleValidation,
  GetDetailCompanyController,
);

router.put(
  "/users/company/update/:uuid",
  authenticateTokenGuard,
  authenticateTokenRole(COMPANY_ADMIN_ROLES),
  UpdateCompanyValidator,
  handleValidation,
  UpdateCompanyController,
);

router.delete(
  "/users/company/delete/:uuid",
  authenticateTokenGuard,
  authenticateTokenRole(COMPANY_ADMIN_ROLES),
  CompanyUUIDParamValidator,
  handleValidation,
  DeleteCompanyController,
);

module.exports = router;
