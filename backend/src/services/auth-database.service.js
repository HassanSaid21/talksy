import { generateAccessToken, generateRefreshToken } from "../utils/tokens.js";
import { hashToken } from "../utils/hash.js";
import User from "../models/User.js";
import { hashPassword, comparePassword } from "../utils/hash.js";
import RefreshToken from "../models/RefreshToken.js";

export const createUser = async ({ name, email, password }) => {
  try {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  const res = { error: null, user: null };
  if (existingUser) {
    res.error = "Email already in use";
    return res;
  }

  const hashedPassword = await hashPassword(password);

  const user = await User.create({
    name,
    email: normalizedEmail,
    password: hashedPassword,
  });
  res.user = user;
  return res;
  } catch(error){
    if (error.code === 11000) {
      return { error: "Email already in use", user: null };
    }
    console.error("Error creating user:", error);
    throw error;
  }
};

export const authenticateUser = async ({ email, password }) => {
  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    const res = { error: null, user: null };
    if (!user) {
      res.error = "Invalid email or password";
      return res;
    }

  const isMatch = await comparePassword(password, user.password);

  if (!isMatch) {
    res.error = "Invalid email or password";
    return res;
  }

  res.user = user;

  return res;}
  catch (error) {
    console.error("Error authenticating user:", error);
    throw error;
  }
};

// Generate a new access token using a valid refresh token
export const authenticateRefreshToken = async (rawToken) => {
  try {
    const hashedToken = hashToken(rawToken);
    const tokenDoc = await RefreshToken.findOne({ token: hashedToken });
    const res = { error: null, tokenDoc: null };
    if (!tokenDoc) {
      res.error = "Invalid refresh token";
      return res;
    }
    if (tokenDoc.revoked) {
      res.error = "Refresh token has been revoked";
      return res;
    }
    if (new Date() > tokenDoc.expiresAt) {
      res.error = "Refresh token has expired";
      return res;
    }
    res.tokenDoc = tokenDoc;
    return res;
  } catch (error) {
    console.error("Error authenticating refresh token:", error);
    throw error;
  }
};

export const createAuthTokens = async (userId, req, res) => {
  // Generate a new access token and refresh token, save the refresh token in the database, and return both tokens
  try {
    const accessToken = generateAccessToken(userId);

    const rawRefreshToken = generateRefreshToken();

    const hashedRefreshToken = hashToken(rawRefreshToken);
    await RefreshToken.create({
      token: hashedRefreshToken,
      userId,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL),
      deviceInfo: req.headers["user-agent"],
      ipAddress: req.ip,
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
    };
  } catch (error) {
    console.error("Error creating auth tokens:", error);
    throw error;
  }
};




const REFRESH_TOKEN_TTL = 30 * 24 * 60 * 60 * 1000;

export const rotateRefreshToken = async (
  rawToken,
  req,
  { model = RefreshToken, now = new Date() } = {},
) => {
  const tokenHash = hashToken(rawToken);
  const currentToken = await model.findOne({ token: tokenHash });

  if (!currentToken) return { error: "Invalid refresh token" };
  if (currentToken.revoked) {
    // Reuse of a revoked token indicates possible replay/theft; revoke all active tokens for this user.
    await revokeUserRefreshTokens(currentToken.userId, { model });
    return { error: "Refresh token has been revoked" };
  }
  if (now >= currentToken.expiresAt) {
    return { error: "Refresh token has expired" };
  }

  const accessToken = generateAccessToken(currentToken.userId);
  const nextRawToken = generateRefreshToken();
  const nextTokenHash = hashToken(nextRawToken);
  let replacement;

  try {
    // Create first so a database failure here does not invalidate the current token.
    replacement = await model.create({
      token: nextTokenHash,
      userId: currentToken.userId,
      expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL),
      deviceInfo: req.headers["user-agent"],
      ipAddress: req.ip,
    });

    // Compare-and-set: only one request can consume this active refresh token.
    const consumed = await model.findOneAndUpdate(
      {
        _id: currentToken._id,
        revoked: false,
        expiresAt: { $gt: now },
      },
      {
        $set: {
          revoked: true,
          replacedByToken: nextTokenHash,
        },
      },
      { new: true },
    );

    if (!consumed) {
      await model.deleteOne({ _id: replacement._id });
      return { error: "Refresh token is no longer valid" };
    }

    return {
      error: null,
      accessToken,
      refreshToken: nextRawToken,
      userId: currentToken.userId,
    };
  } catch (error) {
    if (replacement?._id) {
      try {
        await model.deleteOne({ _id: replacement._id });
      } catch (cleanupError) {
        console.error("Failed to clean up unused refresh token:", cleanupError);
      }
    }
    console.error("Error rotating refresh token:", error);
    throw error;
  }
};

export const revokeRefreshToken = async (token, newToken) => {
  try {
    token.revoked = true;
    token.replacedByToken = newToken ? hashToken(newToken) : null;
    await token.save();
  } catch (error) {
    console.error("Error revoking refresh token:", error);
    throw error;
  }
};

export const revokeUserRefreshTokens = async (
  userId,
  { model = RefreshToken } = {},
) => {
  try {
    await model.updateMany(
      { userId, revoked: false },
      { $set: { revoked: true } },
    );
  } catch (error) {
    console.error("Error revoking user refresh tokens:", error);
    throw error;
  }
};

export const updateUserProfilePicture = async (userId, profilePictureUrl) => {
  // Implementation for updating user profile picture
  try {
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { profilePicture: profilePictureUrl },
      { returnDocument: "after" },
    ).select("-password");
    return updatedUser;
  } catch (error) {
    console.error("Error updating profile picture:", error);
    throw new Error("Failed to update profile picture");
  }
};


export const getUserById = async (userId) => {
  try {
    const user = await User.findById(userId).select("-password"); 
    return user;
  } catch (error) {
    console.error("Error fetching user by ID:", error);
    throw new Error("Failed to fetch user");
  }     }



