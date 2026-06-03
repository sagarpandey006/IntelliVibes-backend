const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { SECRET } = require("../../../config");
const User = require("../../../models/user/index");
const Joi = require("joi");

const sendEmail = require("../../../utils/sendEmail");

// Validation schema
const schema = Joi.object({
  first_name: Joi.string().required(),
  last_name: Joi.string().required(),
  username: Joi.string().required(),
  email: Joi.string().email().required(),
  phone: Joi.string().required(),
  password: Joi.string()
    .pattern(new RegExp(/^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{6,30}$/))
    .required(),
});


const otpStore = {};

const signUpUser = async (req, res) => {
  try {
    await schema.validateAsync(req.body);

    const { first_name, last_name, username, phone, email, password, type, status } = req.body;

    // Check existing user
    const check_user_exist = await User.findOne({ email });
    if (check_user_exist) {
      return res.status(409).send({
        status: 409,
        message: "User already exists!",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = new User({
      first_name,
      last_name,
      username,
      phone,
      email,
      password: hashedPassword,
      type,
      status,
    });

    await newUser.save();

    // Generate token
    const token = jwt.sign(
      { id: newUser._id, email: newUser.email, type: newUser.type },
      SECRET,
      { expiresIn: "7d" }
    );

    return res.status(201).send({
      status: 201,
      message: "User registered successfully",
      token,
      user: {
        id: newUser._id,
        first_name: newUser.first_name,
        email: newUser.email,
        type: newUser.type,
      },
    });

  } catch (e) {
    return res.status(400).send({
      status: 400,
      message: e.message,
    });
  }
};

const companySignup = async (req, res) => {
  try {
    const { first_name, last_name, username, phone, email, password, type, status, companyName } = req.body;

    const existing = await User.findOne({ email });

    if (existing) {
      return res.status(409).send({
        status: 409,
        message: "Company already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newCompany = new User({
      first_name,
      last_name,
      username,
      phone,
      email,
      password: hashedPassword,
      companyName,
      type: "company",
      status: "Active",
    });

    await newCompany.save();

    const token = jwt.sign(
      {
        id: newCompany._id,
        email: newCompany.email,
        type: newCompany.type,
      },
      SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).send({
      status: 201,
      message: "Company registered successfully",
      token,
      user: newCompany,
    });

  } catch (err) {
    res.status(500).send({
      status: 500,
      message: err.message,
    });
  }
};

module.exports = {
  signUpUser: signUpUser, companySignup,
  otpStore: otpStore
};
