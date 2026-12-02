const API_URL = window.location.protocol === 'file:'
    ? 'http://localhost:3000/api/v1'
    : '/api/v1'

function obterDados() {
    return {
        id: document.getElementById('id').value.trim(),
        produto: document.getElementById('produto').value.trim(),
        tipo: document.getElementById('tipo').value,
        quantidade: document.getElementById('quantidade').value,
        responsavel: document.getElementById('responsavel').value.trim()
    }
}

function mostrarResultado(mensagem) {
    document.getElementById('resultado').innerText = mensagem
}

async function requisitar(url, opcoes = {}) {
    try {
        const response = await fetch(url, opcoes)
        const data = await response.json()

        if (!response.ok) {
            mostrarResultado(data.message || 'Não foi possível concluir a requisição.')
            return null
        }

        return data
    } catch (erro) {
        mostrarResultado(erro.message)
        return null
    }
}

async function criar() {
    const dados = obterDados()

    const data = await requisitar(`${API_URL}/movimentacao`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados)
    })

    if (!data) {
        return
    }

    mostrarResultado(data.message)
    await buscarTodos()
}

async function buscarTodos() {
    const data = await requisitar(`${API_URL}/movimentacoes`)

    if (!data) {
        return
    }

    renderizarLista(data.movimentacoes)
    renderizarEstoque(data.estoques)
}

async function buscarPorId() {
    const id = document.getElementById('id').value.trim()

    if (!id) {
        mostrarResultado('Informe o ID da movimentação.')
        return
    }

    const data = await requisitar(`${API_URL}/movimentacao/${encodeURIComponent(id)}`)

    if (!data) {
        return
    }

    renderizarLista([data.movimentacao])
    renderizarEstoque(data.estoques)
    preencherFormulario(data.movimentacao)
}

async function alterar() {
    const dados = obterDados()

    if (!dados.id) {
        mostrarResultado('Informe o ID da movimentação que deseja alterar.')
        return
    }

    const data = await requisitar(`${API_URL}/movimentacao/${encodeURIComponent(dados.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados)
    })

    if (!data) {
        return
    }

    mostrarResultado(data.message)
    await buscarTodos()
}

async function deletar() {
    const id = document.getElementById('id').value.trim()

    if (!id) {
        mostrarResultado('Informe o ID da movimentação que deseja remover.')
        return
    }

    const data = await requisitar(`${API_URL}/movimentacao/${encodeURIComponent(id)}`, {
        method: 'DELETE'
    })

    if (!data) {
        return
    }

    limparFormulario()
    mostrarResultado(data.message)
    await buscarTodos()
}

function renderizarLista(movimentacoes) {
    const corpo = document.getElementById('corpoMovimentacoes')
    corpo.innerHTML = ''

    if (movimentacoes.length === 0) {
        const linha = document.createElement('tr')
        const celula = document.createElement('td')
        celula.colSpan = 5
        celula.textContent = 'Nenhuma movimentação cadastrada.'
        linha.appendChild(celula)
        corpo.appendChild(linha)
        return
    }

    movimentacoes.forEach((movimentacao) => {
        const linha = document.createElement('tr')
        const valores = [
            movimentacao.id,
            movimentacao.produto,
            movimentacao.tipo === 'E' ? 'Entrada' : 'Saída',
            movimentacao.quantidade,
            movimentacao.responsavel
        ]

        valores.forEach((valor) => {
            const celula = document.createElement('td')
            celula.textContent = valor
            linha.appendChild(celula)
        })

        corpo.appendChild(linha)
    })
}

function renderizarEstoque(estoques = []) {
    const corpo = document.getElementById('corpoEstoque')
    corpo.innerHTML = ''

    if (estoques.length === 0) {
        const linha = document.createElement('tr')
        const celula = document.createElement('td')
        celula.colSpan = 2
        celula.textContent = 'Nenhum produto em estoque.'
        linha.appendChild(celula)
        corpo.appendChild(linha)
        return
    }

    estoques.forEach(({ produto, saldo }) => {
        const linha = document.createElement('tr')
        const valores = [produto, saldo]

        valores.forEach((valor) => {
            const celula = document.createElement('td')
            celula.textContent = valor
            linha.appendChild(celula)
        })
        corpo.appendChild(linha)
    })
}

function preencherFormulario(movimentacao) {
    document.getElementById('id').value = movimentacao.id
    document.getElementById('produto').value = movimentacao.produto
    document.getElementById('tipo').value = movimentacao.tipo
    document.getElementById('quantidade').value = movimentacao.quantidade
    document.getElementById('responsavel').value = movimentacao.responsavel
}

function limparFormulario() {
    document.getElementById('id').value = ''
    document.getElementById('produto').value = ''
    document.getElementById('tipo').value = ''
    document.getElementById('quantidade').value = ''
    document.getElementById('responsavel').value = ''
}