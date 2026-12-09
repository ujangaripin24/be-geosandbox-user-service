const { body, param } = require("express-validator");
const { Op } = require("sequelize");
const { TblCompany } = require("../models");

const CompanyUUIDParamValidator = [
  param("uuid")
    .notEmpty()
    .withMessage("UUID perusahaan wajib diisi")
    .isUUID()
    .withMessage("Format UUID perusahaan tidak valid"),
];

const CreateCompanyValidator = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Nama perusahaan tidak boleh kosong")
    .bail()
    .custom(async (value) => {
      const existing = await TblCompany.findOne({
        where: { name: { [Op.iLike]: value.trim() } },
        attributes: ["uuid"],
      });
      if (existing) {
        throw new Error("Nama perusahaan sudah terdaftar");
      }
      return true;
    }),
  body("address")
    .trim()
    .notEmpty()
    .withMessage("Alamat perusahaan tidak boleh kosong"),
  body("link_location_company")
    .optional({ nullable: true, checkFalsy: true })
    .isURL({ require_protocol: true })
    .withMessage("link_location_company harus berupa URL yang valid (diawali http:// atau https://)"),
  body("instagram")
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .withMessage("instagram harus berupa teks"),
  body("tiktok")
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .withMessage("tiktok harus berupa teks"),
  body("facebook")
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .withMessage("facebook harus berupa teks"),
  body("website")
    .optional({ nullable: true, checkFalsy: true })
    .isURL({ require_protocol: true })
    .withMessage("website harus berupa URL yang valid (diawali http:// atau https://)"),
];

const UpdateCompanyValidator = [
  ...CompanyUUIDParamValidator,
  body("name")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Nama perusahaan tidak boleh kosong")
    .bail()
    .custom(async (value, { req }) => {
      const existing = await TblCompany.findOne({
        where: { name: { [Op.iLike]: value.trim() } },
        attributes: ["uuid"],
      });
      if (existing && String(existing.uuid) !== String(req.params?.uuid)) {
        throw new Error("Nama perusahaan sudah terdaftar");
      }
      return true;
    }),
  body("address")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Alamat perusahaan tidak boleh kosong"),
  body("link_location_company")
    .optional({ nullable: true, checkFalsy: true })
    .isURL({ require_protocol: true })
    .withMessage("link_location_company harus berupa URL yang valid (diawali http:// atau https://)"),
  body("instagram")
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .withMessage("instagram harus berupa teks"),
  body("tiktok")
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .withMessage("tiktok harus berupa teks"),
  body("facebook")
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .withMessage("facebook harus berupa teks"),
  body("website")
    .optional({ nullable: true, checkFalsy: true })
    .isURL({ require_protocol: true })
    .withMessage("website harus berupa URL yang valid (diawali http:// atau https://)"),
];

module.exports = {
  CompanyUUIDParamValidator,
  CreateCompanyValidator,
  UpdateCompanyValidator,
};

