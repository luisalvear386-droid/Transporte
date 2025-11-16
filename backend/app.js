var createError = require('http-errors');
require('dotenv').config({ silent: true });
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var session = require('express-session');
var fileUpload = require('express-fileupload');
var cors = require('cors');
var logger = require('morgan');
var cloudinary = require('cloudinary').v2;

var apiRouter = require('./routes/api');
const login = require('./routes/login');
const novedades = require('./routes/novedades');

var app = express();

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'hbs');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
// session middleware
app.use(session({
  secret: process.env.SESSION_SECRET || 'mi-secreto-local',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 1 day
}));

// make session available in views (optional but helpful)
app.use(function (req, res, next) {
  res.locals.session = req.session;
  next();
});
app.use(express.static(path.join(__dirname, 'public')));
app.use(fileUpload({
  useTempFiles: true,
  tempFileDir: '/tmp/'
}));

const secured = async function (req, res, next) {
  try {
    if (req.session.id_usuario) {
      next();
    } else {
      res.redirect('/login');
    }
  } catch (error) {
    console.log(error);
  }
};

app.use('/api', cors(), apiRouter);
app.use('/login', login);
app.use('/novedades', secured, novedades);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
