import {
  validateSignupInput,
  validateLoginInput,
} from "../validators/auth.validator.js";

import {
  createUser,
  authenticateUser,
  createAuthTokens,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeUserRefreshTokens,
  authenticateRefreshToken,
  updateUserProfilePicture,
  getUserById,
} from "../services/auth-database.service.js";
import { sendEmail } from "../services/email.service.js";
import { buildWelcomeEmailTemplate } from "../emails/welcomeTemplate.js";
import { uploadImageBufferToCloudinary } from "../services/cloudinary-onboarding.js";
import { clearCookie } from "../utils/tokens.js";

export const signup = async (req, res) => {
  try {
    const error = validateSignupInput(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const { error: createUserError, user } = await createUser(req.body);

    if (createUserError) {
      return res.status(400).json({ message: createUserError });
    }
    // Generate access and refresh tokens, set the refresh token in an HTTP-only cookie, and return the access token in the response header
    const { accessToken, refreshToken } = await createAuthTokens(
      user._id,
      req,
      res,
    );

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    const appUrl = process.env.APP_URL ?? "http://localhost:3000";
    try {
      await sendEmail(
        user.email,
        "Welcome to Talksy",
        buildWelcomeEmailTemplate(user.name, `${appUrl}/welcome`),
      );
    } catch (emailError) {
      console.error("Failed to send welcome email:", emailError);
    }
    return res
      .status(201)
      .json({
        message: "User registered successfully",
        accessToken,
        user: { _id: user._id, name: user.name, email: user.email  , profilePicture: user.profilePicture},
      });
  } catch (error) {
    console.error("Error registering user:", error);
    return res.status(500).json({ message: "Internal Server error" });
  }
};

export const login = async (req, res) => {
  try {
    const error = validateLoginInput(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const { error: authenticateUserError, user } = await authenticateUser(
      req.body,
    );

    if (authenticateUserError) {
      return res.status(401).json({ message: authenticateUserError });
    }

    const { accessToken, refreshToken } = await createAuthTokens(
      user._id,
      req,
      res,
    );

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict", 
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    return res
      .status(200)
      .json({
        message: "Login successful",
        user: { _id: user._id, name: user.name, email: user.email ,profilePicture: user.profilePicture},
        accessToken,
      });
  } catch (error) {
    console.error("Error  user login:", error);
    return res.status(500).json({ message: "Internal Server error" });
  }
};

// This endpoint will handle refreshing the access token using the refresh token
export const rotateToken = async (req, res) => {
  try {
    // Get the refresh token from the request cookies
    const { refreshToken } = req.cookies;
    // If no refresh token is provided, return an error
    if (!refreshToken) {
      return res.status(401).json({ message: "No refresh token provided" });
    }
    const {
      error,
      accessToken,
      refreshToken: newRefreshToken,
      userId,
    } = await rotateRefreshToken(refreshToken, req);
    if (error) {
      clearCookie(res);
      return res.status(403).json({ message: error });
    }

    const user = await getUserById(userId);
    if (!user) {
      await revokeUserRefreshTokens(userId);
      clearCookie(res);
      return res.status(401).json({ message: "User not found" });
    }

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({ accessToken, user });
  } catch (error) {
    console.error("Error rotating refresh token:", error);
    return res.status(500).json({ message: "Internal Server error" });
  }
};

export const logout = async (req, res) => {
  try {
    const { refreshToken } = req.cookies;
    if (refreshToken) {
      const { error, tokenDoc } = await authenticateRefreshToken(refreshToken);
      if (!error && tokenDoc) {
        await revokeRefreshToken(tokenDoc, null);
      }
    }
    clearCookie(res)
    return res.status(200).json({ message: "Logout successful" });
  } catch (error) {
    console.error("Error logging out:", error);
    return res.status(500).json({ message: "Internal Server error" });
  }
};

export const updateProfile = async (req, res) => {
  try {
    // The image is parsed by multer (uploadProfilePicture middleware) and
    // provided as a Buffer on req.file.
    if (!req.file) {
      return res
        .status(400)
        .json({ message: "Profile picture file is required" });
    }

    const image = await uploadImageBufferToCloudinary(
      req.file.buffer,
      "talksy/profile_pictures",
    );

    const updatedUser = await updateUserProfilePicture(
      req.user._id,
      image.secureUrl,
    );
    return res.status(200).json({ user: updatedUser });
  } catch (error) {
    console.error("Error updating profile:", error);
    if (error.message === "Image uploads are not configured") {
      return res.status(503).json({ message: error.message });
    }
    if (error?.http_code === 400) {
      return res.status(400).json({ message: "Invalid image file" });
    }
    return res.status(500).json({ message: "Internal Server error" });
  }
};
