import express from 'express'
import db from './repository/index.js'
import cors from 'cors'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const app = express()
const currentDirectory = path.dirname(fileURLToPath(import.meta.url))
const frontendDirectory = path.resolve(currentDirectory, '../front')

app.use(express.json())
app.use(cors())

function calcularEstoque(movimentacoes = db) {
    const saldos = new Map()

    movimentacoes.forEach(({ produto, tipo, quantidade }) => {
        const variacao = tipo === 'E' ? quantidade : -quantidade
        saldos.set(produto, (saldos.get(produto) || 0) + variacao)
    })

    return Array.from(saldos, ([produto, saldo]) => ({ produto, saldo }))
}

function validarEstoque(movimentacoes, res) {
    const estoqueInsuficiente = calcularEstoque(movimentacoes)
        .find(({ saldo }) => saldo < 0)

    if (estoqueInsuficiente) {
        res.status(409).json({
            message: `Estoque insuficiente para o produto "${estoqueInsuficiente.produto}". Saldo resultante: ${estoqueInsuficiente.saldo}.`
        })
        return false
    }

    return true
}

// C
app.post('/api/v1/movimentacao', (req, res) => {
    const id = String(req.body.id ?? '').trim()
    const produto = String(req.body.produto ?? '').trim()
    const tipo = String(req.body.tipo ?? '').trim().toUpperCase()
    const quantidade = Number(req.body.quantidade)
    const responsavel = String(req.body.responsavel ?? '').trim()

    if (!id || !produto || !['E', 'S'].includes(tipo) ||
        !Number.isInteger(quantidade) || quantidade <= 0 || !responsavel) {
        return res.status(400).json({
            message: 'Informe id, produto, tipo (E/S), quantidade positiva e responsável.'
        })
    }

    if (db.some((movimentacao) => movimentacao.id === id)) {
        return res.status(409).json({ message: 'Já existe uma movimentação com este ID.' })
    }

    const movimentacao = { id, produto, tipo, quantidade, responsavel }
    if (!validarEstoque([...db, movimentacao], res)) {
        return
    }

    db.push(movimentacao)

    return res.status(201).json({
        message: 'Movimentação criada com sucesso.',
        movimentacao
    })
})

// R
app.get('/api/v1/movimentacoes', (req, res) => {
    res.json({ movimentacoes: db, estoques: calcularEstoque() })
})

// R
app.get('/api/v1/movimentacao/:id', (req, res) => {
    const movimentacao = db.find((item) => item.id === String(req.params.id).trim())

    if (!movimentacao) {
        return res.status(404).json({ message: 'Movimentação não encontrada.' })
    }

    return res.json({ movimentacao, estoques: calcularEstoque() })
})

// U
app.put('/api/v1/movimentacao/:id', (req, res) => {
    const id = String(req.params.id).trim()
    const index = db.findIndex((item) => item.id === id)

    if (index === -1) {
        return res.status(404).json({ message: 'Movimentação não encontrada.' })
    }

    const produto = String(req.body.produto ?? '').trim()
    const tipo = String(req.body.tipo ?? '').trim().toUpperCase()
    const quantidade = Number(req.body.quantidade)
    const responsavel = String(req.body.responsavel ?? '').trim()

    if (!produto || !['E', 'S'].includes(tipo) ||
        !Number.isInteger(quantidade) || quantidade <= 0 || !responsavel) {
        return res.status(400).json({
            message: 'Informe produto, tipo (E/S), quantidade positiva e responsável.'
        })
    }

    const movimentacao = { id, produto, tipo, quantidade, responsavel }
    const movimentacoesAtualizadas = db.map((item, itemIndex) =>
        itemIndex === index ? movimentacao : item
    )

    if (!validarEstoque(movimentacoesAtualizadas, res)) {
        return
    }

    db[index] = movimentacao

    return res.json({
        message: 'Movimentação atualizada com sucesso.',
        movimentacao
    })
})

// D
app.delete('/api/v1/movimentacao/:id', (req, res) => {
    const index = db.findIndex((item) => item.id === String(req.params.id).trim())

    if (index === -1) {
        return res.status(404).json({ message: 'Movimentação não encontrada.' })
    }

    const movimentacoesAtualizadas = db.filter((_, itemIndex) => itemIndex !== index)
    if (!validarEstoque(movimentacoesAtualizadas, res)) {
        return
    }

    db.splice(index, 1)
    return res.json({ message: 'Movimentação removida com sucesso.' })
})

app.use(express.static(frontendDirectory))

const port = process.env.PORT || 3000
app.listen(port, '0.0.0.0', () => {
    console.log(`Servidor disponível na porta ${port}`)
})
