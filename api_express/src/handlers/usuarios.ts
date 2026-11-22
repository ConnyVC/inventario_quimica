import { Request, Response } from 'express'
import Usuario from '../models/Usuario'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import Rol from '../models/Rol'
import { Op } from 'sequelize'

export const login = async(request:Request, response:Response) => {
    const { correo, password } = request.body
    const SECRET = process.env.SECRET_KEY

    try{
        // Buscar usuario por Clave Primaria, Correo y Estado
        const usuario = await Usuario.findOne({ 
            where: {
                correoInstitucional: correo,
                estado: 1
            },
            include: [Rol]
        })
        
        // 1. Si no existe un usuario activo con ese correo
        if (!usuario) {
            return response.status(401).json({ 
                message: 'El correo institucional no se encuentra registrado o está inactivo' 
            })
        }

        // 2. Verificar la contraseña
            const isPasswordValid = await bcrypt.compare(password, usuario.contrasena)
            if (!isPasswordValid) {
                return response.status(401).json({ message: 'Contraseña incorrecta' })
            }
        
        // 3. Generar el Token JWT si la verificación fue exitosa
        const token = jwt.sign(
            { 
                idUsuario: usuario.idUsuario,
                correo: usuario.correoInstitucional,
                idRol: usuario.idRol,
                nombreRol: usuario.rol?.nombreRol
            },
            SECRET,
            { expiresIn: '1h' }
        )
        response.json({ 
            message: 'Inicio de sesión exitoso', 
            token,
            usuario: {
                idUsuario: usuario.idUsuario,
                idRol: usuario.idRol,
                nombreRol: usuario.rol?.nombreRol
            }  
        })

    } catch(error){
        console.error('Error en el login:', error)
        response.status(500).json({ message: 'Error en el servidor' })
    }
}

export const crearUsuario = async (req: Request, res: Response) => {
  try {
    const { rut, nombres, apellidoPaterno, apellidoMaterno, correoInstitucional, contrasena, idRol } = req.body

    // 1. Validación de formato de RUT
    const regexRut = /^[0-9]{7,8}-[0-9kK]{1}$/
    if (!rut || !regexRut.test(rut.trim())) {
      return res.status(400).json({ 
        success: false, 
        error: 'El RUT ya existe o ingresado está mal. Debe tener el formato XXXXXXXX-X.' 
      })
    }

    // 2. Validación de correo (formato básico con @)
    if (!correoInstitucional || !correoInstitucional.includes('@')) {
      return res.status(400).json({ 
        success: false, 
        error: 'El email está incorrecto o ya está registrado.' 
      })
    }

    // 3. Validar si ya existe el RUT en la base de datos
    const existeRut = await Usuario.findOne({ where: { rut: rut.trim() } })
    if (existeRut) {
      return res.status(400).json({ 
        success: false, 
        error: 'Este RUT ya se encuentra registrado en el sistema.' 
      })
    }

    // 4. Validar si ya existe el correo institucional (búsqueda simple para evitar errores de operadores)
    const existeCorreo = await Usuario.findOne({ 
      where: { correo_institucional: correoInstitucional.trim() } 
    })
    
    if (existeCorreo) {
      return res.status(400).json({ 
        success: false, 
        error: 'El email está incorrecto o ya está registrado.' 
      })
    }

    // 5. Crear el usuario si pasa todas las validaciones
    const nuevoUsuario = await Usuario.create({
      rut: rut.trim(),
      nombres: nombres,
      apellidoPaterno: apellidoPaterno,       
      apellidoMaterno: apellidoMaterno,       
      correoInstitucional: correoInstitucional.trim(), 
      contrasena: contrasena,                 
      idRol: Number(idRol),                   
      estado: 1
    })

    return res.status(201).json({ success: true, data: nuevoUsuario })
  } catch (error) {
    // 🔍 Muestra el error exacto en tu consola de Node para depurar
    console.error('ERROR CRÍTICO AL CREAR USUARIO:', error)
    return res.status(500).json({ success: false, error: 'Error interno en el servidor al procesar el registro.' })
  }
} 

export const obtenerUsuarios = async (req: Request, res: Response) => {
  try {
    const usuarios = await Usuario.findAll()
    return res.json(usuarios)
  } catch (error) {
    console.error('Error al obtener usuarios:', error)
    return res.status(500).json({ error: 'Error interno al obtener usuarios' })
  }
}

//Elimina un usuario
export const eliminarUsuario = async(request:Request,response:Response)=>{
    const {id} = request.params
    //response.json('Eliminar usuario: ' + id)
    const usuario = await Usuario.findByPk(id as unknown as number)
    await usuario.destroy()
    response.json({data: 'Usuario eliminado'}) 
}

//Editar un usuario
export const editarUsuario = async(request:Request,response:Response)=>{
    const {id} = request.params
    //response.json('Editar usuario: ' + id)
    const usuario = await Usuario.findByPk(id as unknown as number)
    await usuario.update(request.body)
    await usuario.save()
    response.json({data: usuario})
}

export const getUsuarioById = async (request: Request, response: Response) => {
  try {
    const { id } = request.params
    const usuario = await Usuario.findByPk(id as unknown as number)

    if (!usuario) {
      return response.status(404).json({ success: false, error: 'Usuario no encontrado' })
    }

    return response.json({ success: true, data: usuario })
  } catch (error) {
    console.error('Error al obtener usuario:', error)
    return response.status(500).json({ success: false, error: 'Error interno del servidor' })
  }
}