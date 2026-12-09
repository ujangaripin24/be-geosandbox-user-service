const { Op, where } = require("sequelize");
const { DetailUsers, TblAddressUsers, TblCompany } = require("../models");
const {
  uploadProfileBufferToS3,
  uploadCoverProfileBufferToS3,
  removePicsFileFromS3,
  removeCoverPicsFileFromS3,
} = require("../pkg/storage/storage-s3.pkg");

const GetAllUsersService = async ({ page = 1, size = 10, search = "" }) => {
  let limit = parseInt(size);
  let offset = (page - 1) * limit;

  let where = search
    ? {
      [Op.or]: [
        { username: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
      ],
    }
    : {};

  let { rows, count } = await DetailUsers.findAndCountAll({
    attributes: [
      "uuid",
      "username",
      "email",
      "role",
      "uuid_company",
      "firstName",
      "lastName",
      "phone",
      "gender",
      "link_pict",
      "link_cover_pics",
    ],
    where,
    offset,
    limit,
    order: [["createdAt", "DESC"]],
  });

  let totalPages = Math.ceil(count / limit);
  return {
    data: rows,
    size: limit,
    page: parseInt(page),
    totalPages,
    totalData: count,
  };
};

const GetUserByUUIDService = async (uuid) => {
  let user = await DetailUsers.findOne({
    where: { uuid },
    attributes: [
      "uuid",
      "username",
      "email",
      "firstName",
      "lastName",
      "phone",
      "gender",
      "link_pict",
      "link_cover_pics",
    ],
  });
  return user;
};

const UserUpdateService = async (uuid, payload) => {
  let user = await DetailUsers.findOne({
    where: { uuid },
  });
  if (!user) {
    throw new Error("User not found");
  }
  // User biasa hanya boleh memperbarui profil pribadi (bukan role atau uuid_company)
  let editableFields = [
    "username",
    "email",
    "firstName",
    "lastName",
    "phone",
    "gender",
    "link_pict",
    "link_cover_pics",
  ];

  for (let field of editableFields) {
    if (Object.prototype.hasOwnProperty.call(payload, field)) {
      user[field] = payload[field];
    }
  }

  await user.save();
  return user;
};

const ManageUserRoleCompanyService = async (uuid, payload) => {
  let user = await DetailUsers.findOne({
    where: { uuid },
  });
  if (!user) {
    throw new Error("User not found");
  }

  if (Object.prototype.hasOwnProperty.call(payload, "role") && payload.role) {
    user.role = payload.role;
  }

  if (Object.prototype.hasOwnProperty.call(payload, "uuid_company")) {
    user.uuid_company =
      payload.uuid_company === "" || payload.uuid_company === null
        ? null
        : payload.uuid_company;
  }

  user.event_type = "EVENT_MANAGE_USER_ROLE_COMPANY";
  await user.save();

  const updatedUser = await DetailUsers.findOne({
    where: { uuid },
    attributes: [
      "uuid",
      "username",
      "email",
      "role",
      "uuid_company",
      "event_type",
      "updatedAt",
    ],
    include: [
      {
        model: TblCompany,
        as: "company",
        attributes: ["uuid", "name", "address"],
      },
    ],
  });

  return updatedUser;
};

const UploadPicsProfileService = async (uuid, file) => {
  let MAX_FILE_SIZE = 5 * 1024 * 1024;

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Ukuran file tidak boleh lebih dari 5MB");
  }

  let user = await DetailUsers.findOne({ where: { uuid } });
  if (!user) {
    throw new Error("User not found");
  }

  let isReplacing = Boolean(user.link_pict);
  if (isReplacing) {
    await removePicsFileFromS3(user.link_pict);
  }

  let { objectKey, fileUrl } = await uploadProfileBufferToS3(uuid, file);
  user.link_pict = fileUrl;
  await user.save();

  return {
    uuid: user.uuid,
    username: user.username,
    link_pict: user.link_pict,
    key: objectKey,
    isReplaced: isReplacing,
  };
};

const UploadCoverPicsProfileService = async (uuid, file) => {
  let MAX_FILE_SIZE = 5 * 1024 * 1024;

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Ukuran file tidak boleh lebih dari 5MB");
  }

  let user = await DetailUsers.findOne({ where: { uuid } });
  if (!user) {
    throw new Error("User not found");
  }
  console.log("[user.service]: user", user);

  let isReplacing = Boolean(user.link_cover_pics);
  if (isReplacing) {
    await removeCoverPicsFileFromS3(user.link_cover_pics);
  }

  let { objectKey, fileUrl } = await uploadCoverProfileBufferToS3(uuid, file);
  user.link_cover_pics = fileUrl;
  await user.save();

  return {
    uuid: user.uuid,
    username: user.username,
    link_cover_pics: user.link_cover_pics,
    key: objectKey,
    isReplaced: isReplacing,
  };
};

const DeletePicsProfileService = async (uuid) => {
  let user = await DetailUsers.findOne({ where: { uuid } });
  if (!user) {
    throw new Error("User not found");
  }

  if (!user.link_pict) {
    throw new Error("Foto profil belum tersedia atau sudah dihapus");
  }

  await removePicsFileFromS3(user.link_pict);
  user.link_pict = "";
  await user.save();

  return {
    uuid: user.uuid,
    username: user.username,
    link_pict: user.link_pict,
  };
};

const DeleteCoverPicsProfileService = async (uuid) => {
  let user = await DetailUsers.findOne({ where: { uuid } });
  if (!user) {
    throw new Error("User not found");
  }

  if (!user.link_cover_pics) {
    throw new Error("Foto sampul belum tersedia atau sudah dihapus");
  }

  await removeCoverPicsFileFromS3(user.link_cover_pics);
  user.link_cover_pics = "";
  await user.save();

  return {
    uuid: user.uuid,
    username: user.username,
    link_cover_pics: user.link_cover_pics,
  };
};

const GetProfileUserDetailService = async (uuid) => {
  let user = await DetailUsers.findOne({
    where: { uuid: uuid },
    include: [{
      model: TblAddressUsers,
      as: 'addresses',
      attributes: ['uuid', 'negara', 'address', 'kota', 'provinsi', 'kode_pos']
    }, {
      model: TblCompany,
      as: 'company',
      attributes: ['uuid', 'name', 'address']
    }]
  });

  if (!user) {
    throw new Error("User not found");
  }

  return {
    username: user.username,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    gender: user.gender,
    link_pict: user.link_pict,
    link_cover_pics: user.link_cover_pics,
    detail: user.addresses,
    company: user.company
  };

}

module.exports = {
  GetAllUsersService,
  GetUserByUUIDService,
  UserUpdateService,
  ManageUserRoleCompanyService,
  UploadPicsProfileService,
  DeletePicsProfileService,
  UploadCoverPicsProfileService,
  DeleteCoverPicsProfileService,
  GetProfileUserDetailService,
};
