const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const User = require('../models/user');

passport.use(
  new LocalStrategy(
    {
      usernameField: "email",
    },
    async (username, password, done) => {
      try {
        const user = await User.findOne({
          email: username.trim().toLowerCase()
        }).exec();

        if (!user || !(await user.validPassword(password))) {
          return done(null, false, {
            message: 'Incorrect email or password.'
          });
        }
        if (!user.active) {
          return done(null, false, {
            message: 'Account is unavailable.'
          });
        }
        if (user.needsPasswordUpgrade()) {
          await user.setPassword(password);
          await user.save();
        }
        return done(null, user);
      } catch (error) {
        return done(error);
      }
    }
  )
);