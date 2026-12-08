<?php
    session_start();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    $dados = array_fill_keys(['nome','email','telefone','mensagem'], '');
    $erros = [];
    $sucesso = !empty($_SESSION['contato_sucesso']);
    unset($_SESSION['contato_sucesso']);
    function e(string $valor): string {
        return htmlspecialchars($valor, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
    function tamanho(string $valor): int {
        return function_exists('mb_strlen')
            ? mb_strlen($valor, 'UTF-8')
            : strlen($valor);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        foreach ($dados as $campo => $valor) {
            $dados[$campo] = isset($_POST[$campo]) && is_string($_POST[$campo]) ? trim($_POST[$campo]) : '';
        }
        $token = $_POST['csrf'] ?? '';
        if (!is_string($token) || !hash_equals($_SESSION['csrf'], $token)) $erros[] = 'Sessão expirada. Tente novamente.';
        if (tamanho($dados['nome']) < 2 || tamanho($dados['nome']) > 100) $erros[] = 'Informe um nome de 2 a 100 caracteres.';
        if (!filter_var($dados['email'], FILTER_VALIDATE_EMAIL) || tamanho($dados['email']) > 100) $erros[] = 'Informe um e-mail válido de até 100 caracteres.';
        if ($dados['telefone'] !== '' && (!preg_match('/^[0-9+() .-]{8,20}$/D', $dados['telefone']) || strlen(preg_replace('/[^0-9]/', '', $dados['telefone'])) < 8)) $erros[] = 'Informe um telefone válido ou deixe o campo vazio.';
        if (tamanho($dados['mensagem']) < 5 || tamanho($dados['mensagem']) > 3000) $erros[] = 'Escreva uma mensagem de 5 a 3000 caracteres.';
        if (!$erros) {
            try {
                require __DIR__ . '/conexao.php';
                $stmt = $conn->prepare('INSERT INTO contatos (nome, email, telefone, mensagem) VALUES (?, ?, ?, ?)');
                $telefone = $dados['telefone'] ?: null;
                $stmt->bind_param('ssss', $dados['nome'], $dados['email'], $telefone, $dados['mensagem']);
                $stmt->execute();
                $stmt->close(); $conn->close();
                $_SESSION['contato_sucesso'] = true;
                $_SESSION['csrf'] = bin2hex(random_bytes(32));
                header('Location: hocworks.php#contato', true, 303);
                exit;
            } catch (Throwable $ex) {
                error_log('Contato: ' . $ex->getMessage());
                $erros[] = 'Não foi possível registrar a mensagem agora. Tente novamente mais tarde.';
            }
        }
        if ($erros) http_response_code(422);
    }
?>
<!DOCTYPE html>
<html lang="pt-br">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Hoc Works - Transformação Digital</title>
    <link rel="stylesheet" href="css/style.css?v=16">
    <link rel="stylesheet" href="css/acessibilidade.css?v=13">
</head>
<body id="inicio">

<a class="skip-link" href="#conteudo">Pular para o conteúdo</a>
<header>
    <a href="#inicio" class="logo-wrapper">
        <img src="img/logo-principal.svg" alt="Hoc Works" class="logo-img logo-principal">

        <img src="img/logo-negativo.svg" alt="Hoc Works" class="logo-img logo-negativo">
    </a>

    <div class="nav-container">
        <nav aria-label="Menu principal">
            <ul>
                <li><a href="#inicio" aria-current="location">Home</a></li>
                <li><a href="#empresa">Empresa</a></li>
                <li><a href="#solucoes">Soluções</a></li>
                <li><a href="#contato">Contato</a></li>
            </ul>
        </nav>
        <button id="theme-toggle" class="theme-switch" aria-label="Alternar Tema"></button>
    </div>
</header>
<main id="conteudo" tabindex="-1">

    <section class="hero" aria-labelledby="hero-titulo">
        <div class="hero-content reveal">
            <h1 id="hero-titulo">Construindo o amanhã do seu negócio, hoje.</h1>
            <p>A união perfeita entre visão de longo prazo e agilidade de execução. Tecnologia escalável para quem não pode esperar.</p>
            <a href="#solucoes" class="btn-primary">EXPLORAR SOLUÇÕES</a>
        </div>
    </section>

    <section>
        <div class="reveal">
            <h2 style="text-align: center; color: var(--text-secondary); font-size: 3.125rem;">O Jeito Hoc de Inovar</h2>
            <p style="text-align: center; max-width: 6000px; margin: 0 auto 3rem auto;">
                Não somos apenas desenvolvedores. Somos mentores tecnológicos que<br>
                traduzem código complexo em resultados de negócios claros.
            </p>
        </div>

        <div class="mvv-cards reveal">
            <article class="card card-missao">
                <h3>Missão</h3>
                <p>Democratizar a inovação através de ferramentas tecnológicas escaláveis e acessíveis.</p>
            </article>

            <article class="card card-visao">
                <h3>Visão</h3>
                <p>Ser a parceira estratégica referência em adaptar a complexidade tecnológica à realidade de cada negócio.</p>
            </article>

            <article class="card card-valores">
                <h3>Valores</h3>
                <p>Parceria, Escalabilidade, Clareza e Inovação Acessível</p>
            </article>
        </div>
    </section>

    <section id="empresa" class="reveal" aria-labelledby="empresa-titulo" tabindex="-1">
        <div class="contact-grid">
            <div>
                <h2 id="empresa-titulo" class="text-destaque" style="font-size: 2em; color: var(--rosa-beta);">Quem Somos</h2>
                <h3 style="font-weight: 300; margin-bottom: 2rem;">Inovação Construída em Parceria</h3>
                <p>A Hoc Works nasceu de uma premissa simples: a tecnologia não deve ser uma barreira, mas sim uma ponte.</p>
                <br>
                <p>Nossa personalidade é <strong>mentora, didática e visionária</strong>. Isso significa que não entregamos apenas software; entregamos entendimento. Democratizamos o acesso a ferramentas de ponta, permitindo que desde startups em garagem até multinacionais alcancem seus futuros desejados.</p>
            </div>
            <div class="empresa-logo" role="img" aria-label="Logo da Hoc Works">
                <div class="empresa-logo-giro"></div>
            </div>
        </div>
    </section>

    <section class="reveal" aria-labelledby="equipe">
        <h2 id="equipe" class="text-destaque">
            Nossa equipe
        </h2>

        <div class="card-container team-grid">
            <article class="card team-card">
                <div class="team-avatar">
                    <img
                        src="img/carol.jpeg"
                        alt="Carolina"
                        loading="lazy"
                        width="150"
                        height="150"
                    >
                </div>

                <h3>Carolina</h3>
                <p>Líder — Desenvolvedora Full Stack</p>
            </article>

            <article class="card team-card">
                <div class="team-avatar">
                    <img
                        src="img/maria.jpeg"
                        alt="Maria Luísa"
                        loading="lazy"
                        width="150"
                        height="150"
                    >
                </div>

                <h3>Maria Luísa</h3>
                <p>Analista de dados — Desenvolvedora Front-end — Designer</p>
            </article>

            <article class="card team-card">
                <div class="team-avatar">
                    <img
                        src="img/vitoria.jpeg"
                        alt="Vitória"
                        loading="lazy"
                        width="150"
                        height="150"
                    >
                </div>

                <h3>Vitória</h3>
                <p>Documentação — Analista de dados</p>
            </article>

            <article class="card team-card">
                <div class="team-avatar">
                    <img
                        src="img/walter.jpeg"
                        alt="Walter"
                        loading="lazy"
                        width="150"
                        height="150"
                    >
                </div>

                <h3>Walter</h3>
                <p>Desenvolvedor de Banco de Dados — Designer</p>
            </article>

        </div>

    </section>

    <div class="solutions-page">
        <section id="solucoes" class="solutions-intro reveal" aria-labelledby="solucoes-titulo" tabindex="-1">
            <p class="eyebrow">PORTFÓLIO HOC WORKS</p>
            <h2 id="solucoes-titulo" class="text-destaque">Nossas soluções</h2>
            <p>Conheça os projetos que desenvolvemos e as possibilidades que queremos explorar.</p>
        </section>

        <section class="project-section reveal" aria-label="ImuniDigital">
            <article class="project-feature">
                <div class="project-visual">
                    <a id="imuni-link" class="project-logo-link" target="_blank" rel="noopener noreferrer">
                        <img src="img/IMUNI (10).png" alt="ImuniDigital" width="745" height="497" decoding="async">
                    </a>
                </div>
                <div class="project-copy">
                    <p>
                        Uma caderneta de vacinação digital
                        pensada para facilitar o acompanhamento
                        vacinal pessoal e familiar.
                    </p>
                </div>
            </article>
        </section>

        <section class="future-section reveal" aria-labelledby="future-title">
            <p class="eyebrow">O FUTURO COMEÇA HOJE</p>
            <h2 id="future-title" class="text-destaque">
                Soluções futuras
            </h2>
            <p>
                Transformando ideias em soluções tecnológicas
                que simplificam o presente e constroem o futuro.
            </p>

            <div class="future-grid">
                <details class="future-card">
                    <summary>
                        <span class="future-icon" aria-hidden="true">01</span>
                        <strong>Gestão digital</strong>
                        <span>
                            Simplificando processos e conectando
                            informações.
                        </span>
                    </summary>
                    <p>
                        Soluções que auxiliam na organização,
                        no planejamento e na gestão de atividades.
                    </p>
                </details>

                <details class="future-card">
                    <summary>
                        <span class="future-icon" aria-hidden="true">02</span>
                        <strong>Automação</strong>
                        <span>
                            Facilitando e agilizando as tarefas
                            do dia a dia.
                        </span>
                    </summary>
                    <p>
                        Tecnologia que otimiza processos, reduz
                        esforços repetitivos e proporciona
                        mais produtividade.
                    </p>
                </details>

                <details class="future-card">
                    <summary>
                        <span class="future-icon"
                              aria-hidden="true">03</span>

                        <strong>Acessibilidade digital</strong>

                        <span>
                            Conectando pessoas e tecnologia
                            sem barreiras.
                        </span>
                    </summary>
                    <p>
                        Soluções que promovem a inclusão
                        e tornam os recursos digitais
                        mais acessíveis.
                    </p>
                </details>

            </div>

            <p class="future-note">
                Novos projetos, novas possibilidades.
                O futuro está em construção.
            </p>
        </section>
        

    <section id="contato" class="reveal" aria-labelledby="contato-titulo" tabindex="-1">
        <h2 id="contato-titulo" style="text-align: center; margin-bottom: 3rem; font-size: 2em;" class="text-destaque">Vamos falar de futuro?</h2>

        <div class="contact-grid">
            <div>
                <?php if ($sucesso): ?><p class="form-status success" role="status">Mensagem registrada com sucesso!</p><?php endif; ?>
                <?php if ($erros): ?><div class="form-status error" role="alert"><strong>Confira os dados:</strong><ul><?php foreach ($erros as $erro): ?><li><?= e($erro) ?></li><?php endforeach; ?></ul></div><?php endif; ?>
                <form action="hocworks.php#contato" method="POST">
                    <input type="hidden" name="csrf" value="<?= e($_SESSION['csrf']) ?>">
                    <p>Campos marcados com * são obrigatórios.</p>
                    <label for="nome">Nome completo *</label>
                    <input type="text" id="nome" name="nome" value="<?= e($dados['nome']) ?>" autocomplete="name" minlength="2" maxlength="100" required placeholder="Digite seu nome">

                    <label for="email">E-mail * </label>
                    <input type="email" id="email" name="email" value="<?= e($dados['email']) ?>" autocomplete="email" maxlength="100" required placeholder="voce@empresa.com">

                    <label for="telefone">Telefone / WhatsApp</label>
                    <input type="tel" id="telefone" name="telefone" value="<?= e($dados['telefone']) ?>" autocomplete="tel" maxlength="20" placeholder="(11) 99999-9999">

                    <label for="mensagem">Descreva seu desafio *</label>
                    <textarea id="mensagem" name="mensagem" rows="5" minlength="5" maxlength="3000" required placeholder="Conte um pouco sobre o que sua empresa precisa..."><?= e($dados['mensagem']) ?></textarea>

                    <button type="submit" class="btn-primary" style="width: 100%;">ENVIAR MENSAGEM</button>
                </form>
            </div>

            <div>
                <div class="map-container" style="margin-bottom: 2rem;">
                    <iframe title="Mapa de localização da Hoc Works"
                        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3656.053703957866!2d-46.5966689!3d-23.6023985!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x94ce5b932822167d%3A0x6295551351119564!2sEstr.%20das%20L%C3%A1grimas%2C%202461%20-%20S%C3%A3o%20Jo%C3%A3o%20Cl%C3%ADmaco%2C%20S%C3%A3o%20Paulo%20-%20SP%2C%2004232-000!5e0!3m2!1spt-BR!2sbr!4v1700000000000!5m2!1spt-BR!2sbr"
                        allowfullscreen=""
                        loading="lazy"
                        referrerpolicy="no-referrer-when-downgrade">
                    </iframe>
                </div>

                <h3 style="color: var(--roxo-senior);">Hoc Works Tower</h3>
                <p style="opacity: 0.9;">
                    Estrada das Lágrimas, 2461<br>
                    Bairro São João Clímaco, Heliópolis<br>
                    São Paulo - SP<br>
                    CEP 04232-000
                </p>
                <br>
                <h4 style="color: var(--azul-limpo);">Canais Diretos</h4>
                <p><strong>Comercial:</strong> contato@hocworks.com.br</p>
                <p><strong>Parcerias:</strong> partners@hocworks.com.br</p>
                <p><strong>Telefone:</strong> +55 (11) 99999-9999</p>
            </div>
        </div>
    </section>
</main>

<footer>
    <div class="social-links">
        <a href="https://instagram.com/hocworks" target="_blank" rel="noopener noreferrer" class="social-icon" aria-label="Siga-nos no Instagram">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512">
                <defs>
                    <linearGradient id="gradiente-instagram" x1="0%" y1="100%" x2="100%" y2="0%">
                        <stop offset="0%" style="stop-color:#f66e06;stop-opacity:1" />
                        <stop offset="50%" style="stop-color:#f01f5c;stop-opacity:1" />
                        <stop offset="100%" style="stop-color:#843f99;stop-opacity:1" />
                    </linearGradient>
                </defs>
                <path d="M224.1 141c-63.6 0-114.9 51.3-114.9 114.9s51.3 114.9 114.9 114.9S339 319.5 339 255.9 287.7 141 224.1 141zm0 189.6c-41.1 0-74.7-33.5-74.7-74.7s33.5-74.7 74.7-74.7 74.7 33.5 74.7 74.7-33.6 74.7-74.7 74.7zm146.4-194.3c0 14.9-12 26.8-26.8 26.8-14.9 0-26.8-12-26.8-26.8s12-26.8 26.8-26.8 26.8 12 26.8 26.8zm76.1 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.8 0-184.8zM398.8 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z"/>
            </svg>
        </a>

    <a href="https://mail.google.com/mail/?view=cm&fs=1&to=hocworks1@gmail.com"
        target="_blank"
        rel="noopener noreferrer"
        class="social-icon"
        aria-label="Enviar e-mail para a Hoc Works">

        <svg xmlns="http://www.w3.org/2000/svg"
         viewBox="0 0 24 24">

            <rect x="2" y="4"
              width="20" height="16"
              rx="2"
              fill="none"
              stroke="currentColor"
              stroke-width="2"/>

            <path d="M2 6 L12 13 L22 6"
              fill="none"
              stroke="currentColor"
              stroke-width="2"/>

        </svg>
    </a>

    </div>

    <p style="margin-top: 1rem; font-size: 0.9rem; opacity: 0.7;">
        &copy; 2025 Hoc Works. Construindo o amanhã do seu negócio, hoje.
    </p>
</footer>

    <script src="js/config.js" defer></script>
    <script src="js/script.js?v=13" defer></script>
    <script src="js/acessibilidade.js" defer></script>
</body>
</html>
