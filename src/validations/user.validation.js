const { body, param } = require("express-validator");
const db = require("../models/index");
const DetailUsers = db.DetailUsers;
const TblCompany = db.TblCompany;

const ALLOWED_ROLES = ["SUPERADMIN", "ADMIN", "USER", "GUEST"];

const UpdateUserValidator = [
  body("email")
    .optional()
    .isEmail()
    .withMessage("Email tidak valid")
    .bail()
    .custom(async (value, { req }) => {
      const existingUser = await DetailUsers.findOne({
        where: { email: value },
        attributes: ["uuid"],
      });

      if (
        existingUser &&
        String(existingUser.uuid) !== String(req.user?.uuid)
      ) {
        throw new Error("email sudah terdaftar");
      }

      return true;
    }),
  body("username").optional().notEmpty().withMessage("username tidak boleh kosong"),
  body("firstName").optional().notEmpty().withMessage("firstName tidak boleh kosong"),
  body("lastName").optional().notEmpty().withMessage("lastName tidak boleh kosong"),
  body("phone").optional().notEmpty().withMessage("phone tidak boleh kosong"),
  body("gender").optional().notEmpty().withMessage("gender tidak boleh kosong"),
  body("link_pict").optional().notEmpty().withMessage("link_pict tidak boleh kosong"),
];

const ManageUserValidator = [
  param("uuid")
    .notEmpty()
    .withMessage("UUID user wajib diisi")
    .isUUID()
    .withMessage("Format UUID user tidak valid"),
  body("role")
    .optional()
    .isIn(ALLOWED_ROLES)
    .withMessage(`Role harus salah satu dari: ${ALLOWED_ROLES.join(", ")}`),
  body("uuid_company")
    .optional({ nullable: true })
    .custom(async (value) => {
      if (value === null || value === "") {
        return true;
      }
      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(String(value))) {
        throw new Error("Format uuid_company tidak valid");
      }
      const company = await TblCompany.findOne({
        where: { uuid: value },
        attributes: ["uuid"],
      });
      if (!company) {
        throw new Error("Company dengan uuid_company tersebut tidak ditemukan");
      }
      return true;
    }),
  body().custom((value) => {
    const hasRole = Object.prototype.hasOwnProperty.call(value || {}, "role");
    const hasCompany = Object.prototype.hasOwnProperty.call(
      value || {},
      "uuid_company",
    );
    if (!hasRole && !hasCompany) {
      throw new Error(
        "Minimal salah satu field 'role' atau 'uuid_company' wajib dikirim",
      );
    }
    return true;
  }),
];

module.exports = { UpdateUserValidator, ManageUserValidator };
