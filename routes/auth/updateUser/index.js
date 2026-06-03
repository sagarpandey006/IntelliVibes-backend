// const User = require("../../../models/user/index");

// const updateUser = async (req, res) => {
//   try {
//     const userId = req.params.id;

//     // Only allowed fields for update
//     const allowedUpdates = ["status"];
//     const updates = {};

//     for (let key of allowedUpdates) {
//       if (req.body[key] !== undefined) {
//         updates[key] = req.body[key];
//       }
//     }

//     // Update in DB
//     const updatedUser = await User.findByIdAndUpdate(
//       userId,
//       { $set: updates },
//       { new: true }
//     ).select("-password");

//     if (!updatedUser) {
//       return res.status(404).json({
//         message: "User not found",
//       });
//     }

//     return res.status(200).json({
//       message: "User updated successfully",
//       user: updatedUser,
//     });

//   } catch (error) {
//     console.error("Update User Error:", error);
//     return res.status(500).json({
//       message: "Server error",
//       error: error.message,
//     });
//   }
// };

// module.exports = updateUser;

const User = require("../../../models/user/index");

const updateUser = async (req, res) => {
  try {
    const userId = req.params.id;

    const allowedUpdates = [
      "first_name",
      "last_name",
      "username",
      "email",
      "phone",
      "image",
      "status"
    ];

    const updates = {};

    Object.keys(req.body).forEach((key) => {
      if (allowedUpdates.includes(key)) {
        if (key === "email") {
          updates[key] = req.body[key].toLowerCase().trim();
        } else {
          updates[key] = req.body[key];
        }
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided",
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User updated successfully",
      user: updatedUser,
    });

  } catch (error) {
    console.error("Update User Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = updateUser;

