var express = require('express');
var router = express.Router();
var util = require('util');
var novedadesModel = require('../models/novedades');
var cloudinary = require('cloudinary').v2;

const uploader = util.promisify(cloudinary.uploader.upload);
const destroy = util.promisify(cloudinary.uploader.destroy);

router.get('/', async function (req, res, next) {
  var novedades = await novedadesModel.getNovedades();
  novedades = novedades.map(novedad => {
    if (novedad.img_id) {
      const imagen = cloudinary.image(novedad.img_id, {
        width: 100,
        height: 100,
        crop: 'fill'
      });
      return { ...novedad, imagen };
    } else {
      return {
        ...novedad,
        imagen: ''
      };
    }
  });

  res.render('novedades', {
    layout: 'layout',
    usuario: req.session.nombre,
    novedades
  });
});

router.get('/agregar', (req, res, next) => {
  res.render('agregar', {
    layout: 'layout'
  });
});

router.post('/agregar', async (req, res, next) => {
  try {
    if (req.body.titulo && req.body.titulo.trim() !== "" && 
        req.body.subtitulo && req.body.subtitulo.trim() !== "" && 
        req.body.cuerpo && req.body.cuerpo.trim() !== "") {
      
      var img_id = '';
      if (req.files && Object.keys(req.files).length > 0) {
        let imagen = req.files.imagen;
        img_id = (await uploader(imagen.tempFilePath)).public_id;
      }

      await novedadesModel.insertNovedad({
        ...req.body,
        img_id
      });
      res.redirect('/novedades');
    } else {
      res.render('agregar', {
        layout: 'layout',
        error: true,
        message: 'Todos los campos son obligatorios'
      });
    }
  } catch (error) {
    console.log(error);
    res.render('agregar', {
      layout: 'layout',
      error: true,
      message: 'No se pudo agregar la novedad'
    });
  }
});

router.get('/eliminar/:id', async (req, res, next) => {
  var id = req.params.id;

  let novedad = await novedadesModel.getNovedadById(id);
  if (novedad.img_id) {
    await destroy(novedad.img_id);
  }

  await novedadesModel.deleteNovedadById(id);
  res.redirect('/novedades')
});

router.get('/modificar/:id', async (req, res, next) => {
  let id = req.params.id;
  let novedad = await novedadesModel.getNovedadById(id);
  res.render('modificar', {
    layout: 'layout',
    novedad
  })
});

router.post('/modificar', async (req, res, next) => {
  try {
    let img_id = req.body.img_original;
    let borrar_img_vieja = false;
    if (req.body.img_delete === "1") {
      borrar_img_vieja = true;
      img_id = null;
    } else{
      if (req.files && Object.keys(req.files).length > 0) {
        let imagen = req.files.imagen;
        img_id = (await uploader(imagen.tempFilePath)).public_id;
        borrar_img_vieja = true;
      }
    }
    if (borrar_img_vieja && req.body.img_original) {
      await destroy(req.body.img_original);
    }

    let obj = {
      titulo: req.body.titulo,
      subtitulo: req.body.subtitulo,
      cuerpo: req.body.cuerpo,
      img_id
    };

    await novedadesModel.modificarNovedadById([obj, req.body.id]);
    res.redirect('/novedades');
  } catch (error) {
    console.log(error);
    res.render('modificar', {
      layout: 'layout',
      error: true,
      message: 'No se pudo modificar la novedad'
    });
  }
});

module.exports = router;