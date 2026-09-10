<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>FoodThread – Chia sẻ ẩm thực</title>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,700;1,500&family=DM+Sans:ital,wght@0,300;0,400;0,500;1,400&display=swap" rel="stylesheet" />
    <style>
        :root {
            --cream: #FAF7F2;
            --cream2: #F2EDE4;
            --cream3: #EAE3D8;
            --ink: #1C1812;
            --ink2: #3D3629;
            --ink3: #7A6F62;
            --ink4: #AFA89F;
            --orange: #C85A1E;
            --orange2: #E87040;
            --orange-light: #F4A96A;
            --orange-pale: #FFF0E6;
            --green: #2D6A4F;
            --green-light: #74C69D;
            --green-pale: #E8F5EE;
            --blue: #4361EE;
            --blue-pale: #EEF2FF;
            --red: #E63946;
            --red-pale: #FEF0F0;
            --border: #E0D8CC;
            --border2: #D0C8BC;
            --card: #FFFFFF;
            --serif: 'Playfair Display',Georgia,serif;
            --sans: 'DM Sans',sans-serif;
            --shadow: 0 2px 12px rgba(28,24,18,0.07);
        }

        *, *::before, *::after {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

        html {
            scroll-behavior: smooth;
        }

        body {
            font-family: var(--sans);
            background: var(--cream);
            color: var(--ink);
            min-height: 100vh;
            overflow-x: hidden;
        }

        /* ===== LAYOUT ===== */
        .app {
            display: grid;
            grid-template-columns: 240px 1fr 240px;
            min-height: 100vh;
            max-width: 1280px;
            margin: 0 auto;
        }

        .page {
            display: none;
        }

            .page.active {
                display: block;
                min-height: 100vh;
            }

        /* ===== SIDEBAR ===== */
        .sidebar {
            position: sticky;
            top: 0;
            height: 100vh;
            display: flex;
            flex-direction: column;
            padding: 28px 16px;
            border-right: 1px solid var(--border);
            background: var(--cream);
            overflow-y: auto;
        }

        .logo {
            font-family: var(--serif);
            font-size: 22px;
            font-weight: 700;
            color: var(--orange);
            margin-bottom: 36px;
            display: flex;
            align-items: center;
            gap: 8px;
            cursor: pointer;
        }

        .logo-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: var(--orange);
            flex-shrink: 0;
        }

        .nav {
            display: flex;
            flex-direction: column;
            gap: 2px;
        }

        .nav-item {
            display: flex;
            align-items: center;
            gap: 11px;
            padding: 10px 13px;
            border-radius: 12px;
            font-size: 14px;
            font-weight: 400;
            color: var(--ink2);
            cursor: pointer;
            transition: all .15s;
            text-decoration: none;
            border: none;
            background: transparent;
            font-family: var(--sans);
            width: 100%;
            text-align: left;
        }

            .nav-item:hover {
                background: var(--cream2);
                color: var(--ink);
            }

            .nav-item.active {
                background: var(--orange);
                color: white;
                font-weight: 500;
            }

            .nav-item svg {
                width: 17px;
                height: 17px;
                flex-shrink: 0;
            }

        .nav-divider {
            height: 1px;
            background: var(--border);
            margin: 10px 0;
        }

        .sidebar-bottom {
            margin-top: auto;
            padding-top: 16px;
        }

        .user-chip {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 12px;
            border-radius: 12px;
            border: 1px solid var(--border);
            cursor: pointer;
            transition: background .15s;
        }

            .user-chip:hover {
                background: var(--cream2);
            }

        .user-avatar {
            width: 34px;
            height: 34px;
            border-radius: 50%;
            background: linear-gradient(135deg,var(--orange-light),var(--orange));
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 13px;
            font-weight: 500;
            color: white;
            flex-shrink: 0;
        }

        .user-name {
            font-size: 13px;
            font-weight: 500;
            color: var(--ink);
        }

        .user-handle {
            font-size: 11px;
            color: var(--ink3);
        }

        /* ===== RIGHT SIDEBAR ===== */
        .right-sidebar {
            padding: 24px 16px;
            position: sticky;
            top: 0;
            height: 100vh;
            overflow-y: auto;
            border-left: 1px solid var(--border);
        }

        .rs-section {
            margin-bottom: 26px;
        }

        .rs-title {
            font-family: var(--serif);
            font-size: 16px;
            font-weight: 500;
            color: var(--ink);
            margin-bottom: 12px;
        }

        .search-box {
            display: flex;
            align-items: center;
            gap: 8px;
            background: white;
            border: 1px solid var(--border);
            border-radius: 12px;
            padding: 9px 14px;
            margin-bottom: 14px;
        }

            .search-box svg {
                width: 14px;
                height: 14px;
                color: var(--ink3);
                flex-shrink: 0;
            }

            .search-box input {
                border: none;
                background: transparent;
                font-family: var(--sans);
                font-size: 13px;
                color: var(--ink);
                outline: none;
                width: 100%;
            }

                .search-box input::placeholder {
                    color: var(--ink3);
                }

        .filter-pills {
            display: flex;
            flex-wrap: wrap;
            gap: 5px;
            margin-bottom: 14px;
        }

        .pill {
            padding: 5px 11px;
            border-radius: 20px;
            font-size: 12px;
            cursor: pointer;
            border: 1px solid var(--border);
            color: var(--ink2);
            background: white;
            transition: all .15s;
        }

            .pill.active {
                background: var(--orange);
                color: white;
                border-color: var(--orange);
            }

            .pill:hover:not(.active) {
                border-color: var(--orange);
                color: var(--orange);
            }

        .mini-map {
            border-radius: 14px;
            overflow: hidden;
            border: 1px solid var(--border);
            margin-bottom: 12px;
            height: 150px;
            background: linear-gradient(160deg,#D5F5E3 0%,#9FE1CB 60%,#5DCAA5 100%);
            position: relative;
        }

        .map-my-loc {
            position: absolute;
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: #4361EE;
            border: 3px solid white;
            box-shadow: 0 0 0 5px rgba(67,97,238,.18);
            left: 48%;
            top: 55%;
        }

        .map-expand-btn {
            position: absolute;
            bottom: 8px;
            right: 8px;
            background: white;
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 5px 10px;
            font-size: 11px;
            font-weight: 500;
            color: var(--ink);
            cursor: pointer;
            font-family: var(--sans);
        }

        .resto-item {
            display: flex;
            gap: 9px;
            padding: 9px 0;
            border-bottom: 1px solid var(--border);
            cursor: pointer;
            align-items: center;
        }

            .resto-item:last-child {
                border-bottom: none;
            }

        .resto-thumb {
            width: 44px;
            height: 44px;
            border-radius: 10px;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 20px;
        }

        .rt1 {
            background: linear-gradient(135deg,#FDEBD0,#F4A96A);
        }

        .rt2 {
            background: linear-gradient(135deg,#D5F5E3,#74C69D);
        }

        .rt3 {
            background: linear-gradient(135deg,#D6EAF8,#85C1E9);
        }

        .rt4 {
            background: linear-gradient(135deg,#FAD7D7,#EC7063);
        }

        .resto-name {
            font-size: 13px;
            font-weight: 500;
            color: var(--ink);
        }

        .resto-meta {
            font-size: 11px;
            color: var(--ink3);
            margin-top: 1px;
        }

        .resto-dist {
            font-size: 10px;
            color: var(--green);
            background: var(--green-pale);
            padding: 2px 7px;
            border-radius: 6px;
            white-space: nowrap;
        }

        .tag-item {
            display: flex;
            align-items: center;
            gap: 0;
            padding: 7px 8px;
            border-radius: 10px;
            cursor: pointer;
            transition: background .1s;
        }

            .tag-item:hover {
                background: var(--cream2);
            }

        .tag-hash {
            font-size: 16px;
            color: var(--orange);
            margin-right: 10px;
            font-weight: 700;
            font-family: var(--serif);
        }

        .tag-name {
            font-size: 13px;
            color: var(--ink);
            font-weight: 500;
        }

        .tag-count {
            font-size: 11px;
            color: var(--ink3);
            margin-top: 1px;
        }

        /* ===== FEED ===== */
        .feed-header {
            position: sticky;
            top: 0;
            background: rgba(250,247,242,.94);
            backdrop-filter: blur(12px);
            border-bottom: 1px solid var(--border);
            padding: 14px 26px;
            z-index: 10;
        }

        .feed-tabs {
            display: flex;
            gap: 0;
        }

        .feed-tab {
            padding: 7px 18px;
            font-size: 13px;
            font-weight: 400;
            color: var(--ink3);
            cursor: pointer;
            border-bottom: 2px solid transparent;
            transition: all .15s;
        }

            .feed-tab.active {
                color: var(--orange);
                border-bottom-color: var(--orange);
                font-weight: 500;
            }

        .compose-box {
            padding: 18px 26px;
            border-bottom: 1px solid var(--border);
            display: flex;
            gap: 12px;
            align-items: flex-start;
        }

        .compose-avatar {
            width: 38px;
            height: 38px;
            border-radius: 50%;
            background: linear-gradient(135deg,var(--orange-light),var(--orange));
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 14px;
            font-weight: 500;
        }

        .compose-input {
            flex: 1;
        }

            .compose-input input {
                width: 100%;
                border: none;
                background: transparent;
                font-family: var(--sans);
                font-size: 15px;
                color: var(--ink);
                outline: none;
                padding: 6px 0;
            }

                .compose-input input::placeholder {
                    color: var(--ink3);
                }

        .compose-divider {
            height: 1px;
            background: var(--border);
            margin: 8px 0;
        }

        .compose-actions {
            display: flex;
            gap: 5px;
            align-items: center;
            flex-wrap: wrap;
        }

        .compose-btn-icon {
            display: flex;
            align-items: center;
            gap: 5px;
            padding: 6px 11px;
            border-radius: 20px;
            border: 1px solid var(--border);
            font-size: 12px;
            color: var(--ink2);
            cursor: pointer;
            background: transparent;
            font-family: var(--sans);
            transition: all .15s;
        }

            .compose-btn-icon:hover {
                background: var(--cream2);
                border-color: var(--ink3);
            }

            .compose-btn-icon svg {
                width: 13px;
                height: 13px;
            }

        .compose-post {
            margin-left: auto;
            padding: 7px 18px;
            border-radius: 20px;
            background: var(--orange);
            color: white;
            font-size: 13px;
            font-weight: 500;
            border: none;
            cursor: pointer;
            font-family: var(--sans);
            transition: opacity .15s;
        }

            .compose-post:hover {
                opacity: .85;
            }

        .post {
            padding: 18px 26px;
            border-bottom: 1px solid var(--border);
            transition: background .1s;
            cursor: pointer;
        }

            .post:hover {
                background: rgba(200,90,30,.025);
            }

        .post-header {
            display: flex;
            align-items: flex-start;
            gap: 11px;
            margin-bottom: 11px;
        }

        .post-avatar {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 14px;
            font-weight: 500;
            color: white;
        }

        .av1 {
            background: linear-gradient(135deg,#F4A96A,#C85A1E);
        }

        .av2 {
            background: linear-gradient(135deg,#74C69D,#2D6A4F);
        }

        .av3 {
            background: linear-gradient(135deg,#A8DADC,#457B9D);
        }

        .av4 {
            background: linear-gradient(135deg,#FFCBA4,#E76F51);
        }

        .av5 {
            background: linear-gradient(135deg,#D4A5E5,#8E44AD);
        }

        .av6 {
            background: linear-gradient(135deg,#F9CA7B,#E67E22);
        }

        .post-meta {
            flex: 1;
        }

        .post-top {
            display: flex;
            align-items: center;
            gap: 7px;
            flex-wrap: wrap;
        }

        .post-name {
            font-size: 14px;
            font-weight: 500;
            color: var(--ink);
        }

        .post-handle {
            font-size: 12px;
            color: var(--ink3);
        }

        .post-time {
            font-size: 12px;
            color: var(--ink4);
        }

        .post-badge {
            font-size: 11px;
            padding: 2px 9px;
            border-radius: 20px;
            font-weight: 500;
        }

        .badge-recipe {
            background: var(--orange-pale);
            color: var(--orange);
            border: 1px solid #F4C4A0;
        }

        .badge-review {
            background: var(--green-pale);
            color: var(--green);
            border: 1px solid #B3DCC4;
        }

        .badge-location {
            background: var(--blue-pale);
            color: var(--blue);
            border: 1px solid #C5CFFA;
        }

        .badge-video {
            background: var(--red-pale);
            color: var(--red);
            border: 1px solid #F9C0C0;
        }

        .post-text {
            font-size: 15px;
            color: var(--ink2);
            line-height: 1.65;
            margin-bottom: 13px;
        }

            .post-text strong {
                color: var(--ink);
                font-weight: 500;
            }

       .post-images {
            display: grid;
            gap: 4px;
            margin: 10px 0 13px;
            border-radius: 14px;
            overflow: hidden;
            background: #f0ede8;
        }

            .post-images.single {
                grid-template-columns: 1fr;
            }

            .post-images.double {
                grid-template-columns: 1fr 1fr;
            }

            .post-images.triple {
                grid-template-columns: 1fr 1fr;
            }

                .post-images.triple .post-img:first-child {
                    grid-column: span 2;
                }

        .post-img {
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 56px;
            background: #f0ede8;
            min-height: 80px;
        }

        .post-images.double .post-img {
            height: 200px;
        }

        .post-images.triple .post-img {
            height: 160px;
        }

            .post-images.triple .post-img:first-child {
                height: 220px;
            }

        .img-warm {
            background: linear-gradient(160deg,#FDEBD0,#F4A96A);
        }

        .img-green {
            background: linear-gradient(160deg,#D5F5E3,#74C69D);
        }

        .img-blue {
            background: linear-gradient(160deg,#D6EAF8,#85C1E9);
        }

        .img-red {
            background: linear-gradient(160deg,#FADBD8,#EC7063);
        }

        .img-purple {
            background: linear-gradient(160deg,#EDE0F7,#C39BD3);
        }

        .img-yellow {
            background: linear-gradient(160deg,#FEF9E7,#F9CA7B);
        }

        .recipe-steps {
            background: var(--cream2);
            border-radius: 12px;
            padding: 13px 15px;
            margin-bottom: 13px;
        }

        .recipe-steps-title {
            font-family: var(--serif);
            font-size: 13px;
            font-weight: 500;
            color: var(--orange);
            margin-bottom: 8px;
        }

        .step {
            display: flex;
            gap: 9px;
            margin-bottom: 7px;
            align-items: flex-start;
        }

            .step:last-child {
                margin-bottom: 0;
            }

        .step-n {
            width: 21px;
            height: 21px;
            border-radius: 50%;
            background: var(--orange);
            color: white;
            font-size: 10px;
            font-weight: 500;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            margin-top: 1px;
        }

        .step-t {
            font-size: 13px;
            color: var(--ink2);
            line-height: 1.5;
        }

        .location-pill {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            background: white;
            border: 1px solid var(--border);
            border-radius: 10px;
            padding: 8px 13px;
            margin-bottom: 13px;
            cursor: pointer;
            transition: all .15s;
            text-decoration: none;
            width: 100%;
        }

            .location-pill:hover {
                border-color: var(--orange);
                background: #FFF7F2;
            }

        .location-icon {
            width: 28px;
            height: 28px;
            border-radius: 8px;
            background: var(--cream2);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }

            .location-icon svg {
                width: 13px;
                height: 13px;
            }

        .location-name {
            font-size: 13px;
            font-weight: 500;
            color: var(--ink);
        }

        .location-addr {
            font-size: 11px;
            color: var(--ink3);
        }

        .location-map-badge {
            margin-left: auto;
            font-size: 11px;
            color: var(--blue);
            background: var(--blue-pale);
            padding: 3px 8px;
            border-radius: 6px;
            white-space: nowrap;
            flex-shrink: 0;
        }

        .stars-row {
            display: flex;
            align-items: center;
            gap: 2px;
            margin-bottom: 8px;
        }

        .star {
            font-size: 13px;
            color: #F4A96A;
        }

        .star-count {
            font-size: 12px;
            color: var(--ink3);
            margin-left: 4px;
        }

        .post-actions {
            display: flex;
            gap: 2px;
            align-items: center;
            margin-top: 4px;
        }

        .action {
            display: flex;
            align-items: center;
            gap: 5px;
            padding: 6px 10px;
            border-radius: 20px;
            font-size: 13px;
            color: var(--ink3);
            cursor: pointer;
            transition: all .15s;
            border: none;
            background: transparent;
            font-family: var(--sans);
        }

            .action:hover {
                background: var(--cream2);
                color: var(--ink);
            }

            .action.liked {
                color: var(--red);
            }

            .action.saved {
                color: var(--orange);
            }

            .action svg {
                width: 15px;
                height: 15px;
            }

        .action-spacer {
            flex: 1;
        }

        /* ===== PAGE: EXPLORE ===== */
        .page-header {
            padding: 28px 28px 20px;
            border-bottom: 1px solid var(--border);
        }

        .page-title {
            font-family: var(--serif);
            font-size: 26px;
            font-weight: 700;
            color: var(--ink);
            margin-bottom: 4px;
        }

        .page-subtitle {
            font-size: 14px;
            color: var(--ink3);
        }

        .big-search {
            display: flex;
            align-items: center;
            gap: 10px;
            background: white;
            border: 1.5px solid var(--border);
            border-radius: 14px;
            padding: 12px 18px;
            margin: 20px 28px;
            transition: border-color .15s;
        }

            .big-search:focus-within {
                border-color: var(--orange);
            }

            .big-search svg {
                width: 18px;
                height: 18px;
                color: var(--ink3);
                flex-shrink: 0;
            }

            .big-search input {
                border: none;
                background: transparent;
                font-family: var(--sans);
                font-size: 15px;
                color: var(--ink);
                outline: none;
                width: 100%;
            }

                .big-search input::placeholder {
                    color: var(--ink3);
                }

        .category-grid {
            display: grid;
            grid-template-columns: repeat(3,1fr);
            gap: 10px;
            padding: 0 28px 20px;
        }

        .category-card {
            border-radius: 14px;
            padding: 18px 16px;
            cursor: pointer;
            transition: transform .15s;
            display: flex;
            flex-direction: column;
            gap: 8px;
            position: relative;
            overflow: hidden;
        }

            .category-card:hover {
                transform: translateY(-2px);
            }

        .cat-emoji {
            font-size: 32px;
        }

        .cat-name {
            font-size: 14px;
            font-weight: 500;
        }

        .cat-count {
            font-size: 12px;
            opacity: .75;
        }

        .cat1 {
            background: linear-gradient(135deg,#FDEBD0,#F4A96A);
            color: #7A3510;
        }

        .cat2 {
            background: linear-gradient(135deg,#D5F5E3,#74C69D);
            color: #1A4A30;
        }

        .cat3 {
            background: linear-gradient(135deg,#D6EAF8,#85C1E9);
            color: #1A3A6A;
        }

        .cat4 {
            background: linear-gradient(135deg,#FADBD8,#EC7063);
            color: #6A1A1A;
        }

        .cat5 {
            background: linear-gradient(135deg,#EDE0F7,#C39BD3);
            color: #4A1A6A;
        }

        .cat6 {
            background: linear-gradient(135deg,#FEF9E7,#F9CA7B);
            color: #6A4A0A;
        }

        .section-title {
            font-family: var(--serif);
            font-size: 18px;
            font-weight: 500;
            color: var(--ink);
            padding: 0 28px 14px;
        }

        .explore-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            padding: 0 28px 24px;
        }

        .explore-card {
            border-radius: 14px;
            overflow: hidden;
            border: 1px solid var(--border);
            background: white;
            cursor: pointer;
            transition: box-shadow .15s;
        }

            .explore-card:hover {
                box-shadow: var(--shadow);
            }

        .explore-card-img {
            height: 130px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 44px;
        }

        .explore-card-body {
            padding: 10px 12px;
        }

        .explore-card-title {
            font-size: 13px;
            font-weight: 500;
            color: var(--ink);
            margin-bottom: 3px;
        }

        .explore-card-meta {
            font-size: 11px;
            color: var(--ink3);
        }

        /* ===== PAGE: RECIPES ===== */
        .recipe-filters {
            padding: 16px 28px;
            display: flex;
            gap: 8px;
            flex-wrap: wrap;
            border-bottom: 1px solid var(--border);
        }

        .recipe-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 14px;
            padding: 20px 28px;
        }

        .recipe-card {
            border-radius: 16px;
            overflow: hidden;
            border: 1px solid var(--border);
            background: white;
            cursor: pointer;
            transition: all .15s;
        }

            .recipe-card:hover {
                box-shadow: var(--shadow);
                transform: translateY(-2px);
            }

        .recipe-card-img {
            height: 150px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 52px;
        }

        .recipe-card-body {
            padding: 12px 14px;
        }

        .recipe-card-title {
            font-family: var(--serif);
            font-size: 15px;
            font-weight: 500;
            color: var(--ink);
            margin-bottom: 5px;
        }

        .recipe-card-meta {
            font-size: 12px;
            color: var(--ink3);
            display: flex;
            gap: 10px;
            align-items: center;
        }

        .recipe-card-author {
            display: flex;
            align-items: center;
            gap: 6px;
            margin-top: 10px;
        }

        .recipe-mini-avatar {
            width: 22px;
            height: 22px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            color: white;
            font-weight: 500;
        }

        .recipe-author-name {
            font-size: 12px;
            color: var(--ink3);
        }

        .recipe-stats {
            display: flex;
            gap: 10px;
            margin-top: 8px;
        }

        .recipe-stat {
            font-size: 12px;
            color: var(--ink3);
            display: flex;
            align-items: center;
            gap: 3px;
        }

            .recipe-stat svg {
                width: 12px;
                height: 12px;
            }

        .recipe-tag {
            display: inline-block;
            font-size: 10px;
            padding: 2px 8px;
            border-radius: 20px;
            background: var(--orange-pale);
            color: var(--orange);
            margin-top: 6px;
        }

        /* ===== PAGE: MAP ===== */
        .map-page {
            display: grid;
            grid-template-rows: auto 1fr;
            height: 100vh;
            overflow: hidden;
        }

        .map-search-bar {
            padding: 14px 20px;
            border-bottom: 1px solid var(--border);
            display: flex;
            gap: 8px;
            align-items: center;
            background: var(--cream);
        }

            .map-search-bar input {
                flex: 1;
                border: 1px solid var(--border);
                border-radius: 10px;
                padding: 9px 14px;
                font-family: var(--sans);
                font-size: 14px;
                color: var(--ink);
                outline: none;
                background: white;
            }

                .map-search-bar input:focus {
                    border-color: var(--orange);
                }

        .map-filter-btn {
            padding: 8px 14px;
            border-radius: 10px;
            border: 1px solid var(--border);
            background: white;
            font-family: var(--sans);
            font-size: 13px;
            color: var(--ink2);
            cursor: pointer;
            white-space: nowrap;
        }

            .map-filter-btn.active {
                background: var(--orange);
                color: white;
                border-color: var(--orange);
            }

        .map-content {
            display: grid;
            grid-template-columns: 320px 1fr;
            overflow: hidden;
        }

        .map-list {
            overflow-y: auto;
            border-right: 1px solid var(--border);
            background: var(--cream);
        }

        .map-list-header {
            padding: 16px 16px 10px;
            font-family: var(--serif);
            font-size: 15px;
            font-weight: 500;
            color: var(--ink);
        }

        .map-resto-card {
            padding: 12px 16px;
            border-bottom: 1px solid var(--border);
            cursor: pointer;
            transition: background .1s;
            display: flex;
            gap: 10px;
            align-items: flex-start;
        }

            .map-resto-card:hover, .map-resto-card.active {
                background: var(--orange-pale);
            }

        .map-resto-thumb {
            width: 54px;
            height: 54px;
            border-radius: 12px;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 24px;
        }

        .map-resto-info {
            flex: 1;
            min-width: 0;
        }

        .map-resto-name {
            font-size: 14px;
            font-weight: 500;
            color: var(--ink);
            margin-bottom: 3px;
        }

        .map-resto-addr {
            font-size: 11px;
            color: var(--ink3);
            margin-bottom: 4px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .map-resto-tags {
            display: flex;
            gap: 4px;
            flex-wrap: wrap;
        }

        .map-tag {
            font-size: 10px;
            padding: 2px 7px;
            border-radius: 20px;
            background: var(--cream2);
            color: var(--ink2);
        }

        .map-resto-rating {
            display: flex;
            align-items: center;
            gap: 4px;
            margin-top: 4px;
        }

        .map-view {
            background: linear-gradient(160deg,#C8E6DA 0%,#9FE1CB 40%,#5DCAA5 100%);
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
        }

        .map-pin {
            position: absolute;
            cursor: pointer;
            transition: transform .15s;
        }

            .map-pin:hover {
                transform: scale(1.15);
            }

        .map-pin-inner {
            width: 36px;
            height: 36px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 18px;
            border: 3px solid white;
            box-shadow: 0 2px 8px rgba(0,0,0,.2);
        }

        .map-pin-label {
            background: white;
            border-radius: 8px;
            padding: 3px 8px;
            font-size: 11px;
            font-weight: 500;
            color: var(--ink);
            margin-top: 4px;
            text-align: center;
            box-shadow: 0 1px 4px rgba(0,0,0,.12);
            white-space: nowrap;
        }

        .map-my-pin {
            position: absolute;
            left: 52%;
            top: 52%;
        }

        .map-my-dot {
            width: 16px;
            height: 16px;
            border-radius: 50%;
            background: var(--blue);
            border: 3px solid white;
            box-shadow: 0 0 0 8px rgba(67,97,238,.18);
        }

        .map-popup {
            position: absolute;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: white;
            border-radius: 16px;
            padding: 14px 18px;
            border: 1px solid var(--border);
            box-shadow: 0 4px 24px rgba(0,0,0,.12);
            min-width: 260px;
            max-width: 320px;
        }

        .map-popup-name {
            font-family: var(--serif);
            font-size: 16px;
            font-weight: 500;
            color: var(--ink);
            margin-bottom: 4px;
        }

        .map-popup-addr {
            font-size: 12px;
            color: var(--ink3);
            margin-bottom: 10px;
        }

        .map-popup-actions {
            display: flex;
            gap: 8px;
        }

        .map-popup-btn {
            flex: 1;
            padding: 8px;
            border-radius: 10px;
            font-size: 13px;
            font-weight: 500;
            text-align: center;
            cursor: pointer;
            border: 1px solid var(--border);
            font-family: var(--sans);
            text-decoration: none;
        }

            .map-popup-btn.primary {
                background: var(--orange);
                color: white;
                border-color: var(--orange);
            }

            .map-popup-btn.secondary {
                background: white;
                color: var(--ink);
            }

        /* ===== PAGE: REVIEWS ===== */
        .review-hero {
            background: linear-gradient(160deg,#FFF0E6,#FDEBD0);
            padding: 28px 28px 20px;
            border-bottom: 1px solid var(--border);
        }

        .review-search {
            display: flex;
            gap: 8px;
            margin-top: 16px;
        }

            .review-search input {
                flex: 1;
                border: 1px solid var(--border);
                border-radius: 12px;
                padding: 10px 16px;
                font-family: var(--sans);
                font-size: 14px;
                outline: none;
                background: white;
            }

                .review-search input:focus {
                    border-color: var(--orange);
                }

            .review-search button {
                padding: 10px 20px;
                border-radius: 12px;
                background: var(--orange);
                color: white;
                border: none;
                font-family: var(--sans);
                font-size: 14px;
                font-weight: 500;
                cursor: pointer;
            }

        .review-filters-bar {
            padding: 14px 28px;
            display: flex;
            gap: 8px;
            flex-wrap: wrap;
            border-bottom: 1px solid var(--border);
        }

        .review-list {
            padding: 0;
        }

        .review-item {
            padding: 20px 28px;
            border-bottom: 1px solid var(--border);
            display: grid;
            grid-template-columns: 80px 1fr;
            gap: 14px;
            cursor: pointer;
            transition: background .1s;
        }

            .review-item:hover {
                background: rgba(200,90,30,.025);
            }

        .review-thumb {
            height: 80px;
            border-radius: 12px;
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 36px;
        }

        .review-content {
            flex: 1;
        }

        .review-item-header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            margin-bottom: 5px;
        }

        .review-item-name {
            font-family: var(--serif);
            font-size: 16px;
            font-weight: 500;
            color: var(--ink);
        }

        .review-item-cuisine {
            font-size: 12px;
            color: var(--ink3);
        }

        .review-price {
            font-size: 13px;
            font-weight: 500;
            color: var(--green);
        }

        .review-tags {
            display: flex;
            gap: 5px;
            flex-wrap: wrap;
            margin-top: 6px;
        }

        .review-tag {
            font-size: 11px;
            padding: 3px 9px;
            border-radius: 20px;
            background: var(--cream2);
            color: var(--ink2);
        }

        .review-open {
            font-size: 12px;
            color: var(--green);
            font-weight: 500;
        }

        .review-closed {
            font-size: 12px;
            color: var(--red);
            font-weight: 500;
        }

        .review-addr-row {
            display: flex;
            align-items: center;
            gap: 6px;
            margin-top: 6px;
        }

        .review-addr {
            font-size: 12px;
            color: var(--ink3);
        }

        .review-maps-link {
            font-size: 11px;
            color: var(--blue);
            background: var(--blue-pale);
            padding: 2px 8px;
            border-radius: 6px;
            text-decoration: none;
            white-space: nowrap;
        }

        /* ===== PAGE: SAVED ===== */
        .saved-tabs {
            display: flex;
            gap: 0;
            padding: 0 28px;
            border-bottom: 1px solid var(--border);
        }

        .saved-tab {
            padding: 14px 20px;
            font-size: 14px;
            font-weight: 400;
            color: var(--ink3);
            cursor: pointer;
            border-bottom: 2px solid transparent;
            transition: all .15s;
        }

            .saved-tab.active {
                color: var(--orange);
                border-bottom-color: var(--orange);
                font-weight: 500;
            }

        .saved-grid {
            display: grid;
            grid-template-columns: repeat(3,1fr);
            gap: 12px;
            padding: 20px 28px;
        }

        .saved-card {
            border-radius: 14px;
            overflow: hidden;
            border: 1px solid var(--border);
            background: white;
            cursor: pointer;
            transition: all .15s;
            position: relative;
        }

            .saved-card:hover {
                box-shadow: var(--shadow);
                transform: translateY(-2px);
            }

        .saved-card-img {
            height: 120px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 44px;
        }

        .saved-card-body {
            padding: 10px 12px 12px;
        }

        .saved-card-title {
            font-size: 13px;
            font-weight: 500;
            color: var(--ink);
            margin-bottom: 3px;
        }

        .saved-card-meta {
            font-size: 11px;
            color: var(--ink3);
        }

        .saved-remove {
            position: absolute;
            top: 8px;
            right: 8px;
            width: 26px;
            height: 26px;
            border-radius: 50%;
            background: rgba(255,255,255,.9);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            border: 1px solid var(--border);
        }

            .saved-remove svg {
                width: 12px;
                height: 12px;
            }

        /* ===== PAGE: PROFILE ===== */
        .profile-cover {
            height: 160px;
            background: linear-gradient(135deg,#FDEBD0,#F4A96A,#C85A1E);
            position: relative;
        }

        .profile-info {
            padding: 0 28px 20px;
            border-bottom: 1px solid var(--border);
        }

        .profile-avatar-wrap {
            margin-top: -40px;
            margin-bottom: 12px;
            display: flex;
            align-items: flex-end;
            justify-content: space-between;
        }

        .profile-big-avatar {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            background: linear-gradient(135deg,var(--orange-light),var(--orange));
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 28px;
            font-weight: 500;
            color: white;
            border: 4px solid var(--cream);
            position: relative;
            z-index: 10;
        }

        .profile-edit-btn {
            padding: 8px 20px;
            border-radius: 20px;
            border: 1.5px solid var(--border);
            background: white;
            font-family: var(--sans);
            font-size: 13px;
            font-weight: 500;
            color: var(--ink);
            cursor: pointer;
        }

        .profile-name {
            font-family: var(--serif);
            font-size: 22px;
            font-weight: 700;
            color: var(--ink);
        }

        .profile-handle {
            font-size: 14px;
            color: var(--ink3);
            margin-top: 2px;
        }

        .profile-bio {
            font-size: 14px;
            color: var(--ink2);
            line-height: 1.6;
            margin: 10px 0;
        }

        .profile-stats {
            display: flex;
            gap: 24px;
            margin-top: 12px;
        }

        .profile-stat {
            text-align: center;
        }

        .profile-stat-num {
            font-family: var(--serif);
            font-size: 20px;
            font-weight: 700;
            color: var(--ink);
        }

        .profile-stat-label {
            font-size: 12px;
            color: var(--ink3);
            margin-top: 1px;
        }

        .profile-tabs {
            display: flex;
            gap: 0;
            padding: 0 28px;
            border-bottom: 1px solid var(--border);
        }

        .profile-tab {
            padding: 14px 20px;
            font-size: 14px;
            font-weight: 400;
            color: var(--ink3);
            cursor: pointer;
            border-bottom: 2px solid transparent;
            transition: all .15s;
        }

            .profile-tab.active {
                color: var(--orange);
                border-bottom-color: var(--orange);
                font-weight: 500;
            }

        .profile-posts-grid {
            display: grid;
            grid-template-columns: repeat(3,1fr);
            gap: 3px;
            padding: 3px;
        }

        .profile-post-thumb {
            aspect-ratio: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 40px;
            cursor: pointer;
            transition: opacity .15s;
            position: relative;
        }

            .profile-post-thumb:hover::after {
                content: '';
                position: absolute;
                inset: 0;
                background: rgba(200,90,30,.15);
            }

        /* ===== MODAL: POST DETAIL ===== */
        .modal-overlay {
            position: fixed;
            inset: 0;
            background: rgba(28,24,18,.5);
            z-index: 100;
            display: none;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }

            .modal-overlay.open {
                display: flex;
            }

        .modal {
            background: white;
            border-radius: 20px;
            width: 100%;
            max-width: 680px;
            max-height: 90vh;
            overflow-y: auto;
            position: relative;
        }

        .modal-close {
            position: sticky;
            top: 12px;
            left: calc(100% - 44px);
            width: 32px;
            height: 32px;
            border-radius: 50%;
            background: var(--cream2);
            border: 1px solid var(--border);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            font-size: 16px;
            z-index: 10;
            margin: 12px 12px 0 auto;
        }

        .modal-content {
            padding: 0 24px 24px;
        }

        .comment-box {
            display: flex;
            gap: 10px;
            align-items: flex-start;
            padding: 16px 24px;
            border-top: 1px solid var(--border);
        }

        .comment-input {
            flex: 1;
            border: 1px solid var(--border);
            border-radius: 10px;
            padding: 9px 14px;
            font-family: var(--sans);
            font-size: 13px;
            color: var(--ink);
            outline: none;
            resize: none;
        }

            .comment-input:focus {
                border-color: var(--orange);
            }

        .comment-send {
            padding: 9px 16px;
            border-radius: 10px;
            background: var(--orange);
            color: white;
            border: none;
            font-family: var(--sans);
            font-size: 13px;
            cursor: pointer;
        }

        .comment-item {
            padding: 12px 0;
            border-bottom: 1px solid var(--border);
            display: flex;
            gap: 10px;
        }

            .comment-item:last-child {
                border-bottom: none;
            }

        .comment-text {
            font-size: 13px;
            color: var(--ink2);
            line-height: 1.5;
            margin-top: 2px;
        }

        .comment-time {
            font-size: 11px;
            color: var(--ink4);
            margin-top: 3px;
        }

        /* ===== PAGE: WRITE POST ===== */
        .write-page {
            max-width: 600px;
            padding: 28px;
        }

        .write-header {
            font-family: var(--serif);
            font-size: 24px;
            font-weight: 700;
            color: var(--ink);
            margin-bottom: 6px;
        }

        .write-sub {
            font-size: 14px;
            color: var(--ink3);
            margin-bottom: 24px;
        }

        .write-type-grid {
            display: grid;
            grid-template-columns: repeat(4,1fr);
            gap: 8px;
            margin-bottom: 24px;
        }

        .write-type-btn {
            border-radius: 12px;
            padding: 14px 10px;
            border: 1.5px solid var(--border);
            background: white;
            cursor: pointer;
            text-align: center;
            transition: all .15s;
        }

            .write-type-btn:hover, .write-type-btn.active {
                border-color: var(--orange);
                background: var(--orange-pale);
            }

        .write-type-icon {
            font-size: 24px;
            margin-bottom: 6px;
        }

        .write-type-label {
            font-size: 12px;
            font-weight: 500;
            color: var(--ink);
        }

        .write-form {
            display: flex;
            flex-direction: column;
            gap: 14px;
        }

        .write-label {
            font-size: 13px;
            font-weight: 500;
            color: var(--ink);
            margin-bottom: 5px;
        }

        .write-input {
            width: 100%;
            border: 1px solid var(--border);
            border-radius: 10px;
            padding: 10px 14px;
            font-family: var(--sans);
            font-size: 14px;
            color: var(--ink);
            outline: none;
            background: white;
            transition: border-color .15s;
        }

            .write-input:focus {
                border-color: var(--orange);
            }

        .write-textarea {
            width: 100%;
            border: 1px solid var(--border);
            border-radius: 10px;
            padding: 10px 14px;
            font-family: var(--sans);
            font-size: 14px;
            color: var(--ink);
            outline: none;
            background: white;
            resize: vertical;
            min-height: 100px;
            transition: border-color .15s;
        }

            .write-textarea:focus {
                border-color: var(--orange);
            }

        .write-upload {
            border: 1.5px dashed var(--border2);
            border-radius: 12px;
            padding: 28px;
            text-align: center;
            cursor: pointer;
            transition: all .15s;
        }

            .write-upload:hover {
                border-color: var(--orange);
                background: var(--orange-pale);
            }

        .write-upload-icon {
            font-size: 32px;
            margin-bottom: 8px;
        }

        .write-upload-text {
            font-size: 13px;
            color: var(--ink3);
        }

        .write-submit-row {
            display: flex;
            gap: 10px;
            justify-content: flex-end;
            padding-top: 8px;
        }

        .btn-cancel {
            padding: 10px 20px;
            border-radius: 10px;
            border: 1px solid var(--border);
            background: white;
            font-family: var(--sans);
            font-size: 14px;
            color: var(--ink2);
            cursor: pointer;
        }

        .btn-submit {
            padding: 10px 24px;
            border-radius: 10px;
            background: var(--orange);
            color: white;
            border: none;
            font-family: var(--sans);
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: opacity .15s;
        }

            .btn-submit:hover {
                opacity: .85;
            }

        .star-picker {
            display: flex;
            gap: 6px;
            cursor: pointer;
        }

            .star-picker span {
                font-size: 24px;
                transition: transform .1s;
                user-select: none;
            }

                .star-picker span:hover {
                    transform: scale(1.2);
                }

        /* ===== ANIMATIONS ===== */
        @keyframes fadeUp {
            from {
                opacity: 0;
                transform: translateY(14px);
            }

            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        .post, .recipe-card, .review-item, .saved-card, .explore-card, .category-card {
            animation: fadeUp .3s ease both;
        }

            .post:nth-child(2) {
                animation-delay: .05s;
            }

            .post:nth-child(3) {
                animation-delay: .1s;
            }

            .post:nth-child(4) {
                animation-delay: .15s;
            }

            .post:nth-child(5) {
                animation-delay: .2s;
            }

        /* Scrollbar */
        ::-webkit-scrollbar {
            width: 4px;
        }

        ::-webkit-scrollbar-track {
            background: transparent;
        }

        ::-webkit-scrollbar-thumb {
            background: var(--border);
            border-radius: 4px;
        }

        /* ===== AUTH MODAL ===== */
        #auth-modal {
            display: none;
            position: fixed;
            inset: 0;
            background: rgba(28,24,18,0.5);
            backdrop-filter: blur(6px);
            z-index: 9000;
            align-items: center;
            justify-content: center;
        }
        #auth-modal.open { display: flex; }

        .auth-box {
            background: #fff;
            border-radius: 24px;
            padding: 36px 32px 28px;
            width: 100%;
            max-width: 400px;
            box-shadow: 0 24px 60px rgba(28,24,18,0.18);
            animation: fadeUp .25s ease both;
        }

        .auth-logo-wrap {
            font-family: var(--serif);
            font-size: 24px;
            font-weight: 700;
            color: var(--orange);
            text-align: center;
            margin-bottom: 4px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
        }

        .auth-sub {
            text-align: center;
            font-size: 13px;
            color: var(--ink3);
            margin-bottom: 24px;
        }

        .auth-tabs {
            display: flex;
            border: 1.5px solid var(--border);
            border-radius: 12px;
            overflow: hidden;
            margin-bottom: 20px;
        }

        .auth-tab-btn {
            flex: 1;
            padding: 10px;
            text-align: center;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            color: var(--ink3);
            background: transparent;
            border: none;
            font-family: var(--sans);
            transition: all .15s;
        }
        .auth-tab-btn.active { background: var(--orange); color: #fff; }

        .auth-form { display: flex; flex-direction: column; gap: 11px; }
        .auth-form-panel { display: none; flex-direction: column; gap: 11px; }
        .auth-form-panel.active { display: flex; }

        .auth-field { display: flex; flex-direction: column; gap: 4px; }
        .auth-field label { font-size: 12px; font-weight: 500; color: var(--ink3); }

        .auth-input {
            padding: 10px 14px;
            border: 1.5px solid var(--border);
            border-radius: 11px;
            font-family: var(--sans);
            font-size: 14px;
            color: var(--ink);
            outline: none;
            transition: border-color .15s;
        }
        .auth-input:focus { border-color: var(--orange); }

        .auth-submit {
            padding: 12px;
            background: var(--orange);
            color: #fff;
            border: none;
            border-radius: 12px;
            font-family: var(--sans);
            font-size: 15px;
            font-weight: 500;
            cursor: pointer;
            margin-top: 4px;
            transition: background .15s;
        }
        .auth-submit:hover { background: var(--orange2); }
        .auth-submit:disabled { opacity: .6; cursor: not-allowed; }

        .auth-msg {
            border-radius: 10px;
            padding: 9px 13px;
            font-size: 13px;
            display: none;
        }
        .auth-msg.error   { background: var(--red-pale);   color: var(--red);   display: block; }
        .auth-msg.success { background: var(--green-pale); color: var(--green); display: block; }

        .auth-close {
            position: absolute;
            top: 14px; right: 16px;
            background: var(--cream2);
            border: none;
            border-radius: 50%;
            width: 30px; height: 30px;
            font-size: 18px;
            cursor: pointer;
            color: var(--ink3);
            display: flex; align-items: center; justify-content: center;
        }

        /* ===== FOLLOW BUTTON ===== */
        .follow-btn {
            margin-left: auto;
            padding: 4px 12px;
            border-radius: 20px;
            border: 1.5px solid var(--orange);
            background: transparent;
            color: var(--orange);
            font-size: 12px;
            font-weight: 500;
            cursor: pointer;
            font-family: var(--sans);
            transition: all .15s;
            white-space: nowrap;
            flex-shrink: 0;
        }
        .follow-btn:hover {
            background: var(--orange);
            color: white;
        }
        .follow-btn.following {
            background: var(--orange-pale);
            color: var(--orange);
            border-color: transparent;
        }

        /* ===== AUTH REQUIRED POPUP (nhỏ gọn) ===== */
        #auth-required-popup {
            position: fixed;
            bottom: 32px;
            left: 50%;
            transform: translateX(-50%) translateY(20px);
            background: var(--ink);
            color: white;
            border-radius: 16px;
            padding: 14px 20px;
            display: flex;
            align-items: center;
            gap: 14px;
            box-shadow: 0 8px 32px rgba(28,24,18,.25);
            z-index: 200;
            opacity: 0;
            pointer-events: none;
            transition: opacity .2s, transform .2s;
            white-space: nowrap;
            font-size: 14px;
        }
        #auth-required-popup.show {
            opacity: 1;
            pointer-events: all;
            transform: translateX(-50%) translateY(0);
        }
        #auth-required-popup .popup-msg { color: rgba(255,255,255,.85); }
        #auth-required-popup .popup-login {
            padding: 7px 16px;
            border-radius: 10px;
            background: var(--orange);
            color: white;
            border: none;
            font-family: var(--sans);
            font-size: 13px;
            font-weight: 500;
            cursor: pointer;
        }
        #auth-required-popup .popup-register {
            padding: 7px 16px;
            border-radius: 10px;
            background: transparent;
            color: rgba(255,255,255,.8);
            border: 1px solid rgba(255,255,255,.25);
            font-family: var(--sans);
            font-size: 13px;
            cursor: pointer;
        }
        #sidebar-user  { display: none;  flex-direction: column; gap: 8px; }

        .btn-login-sidebar {
            width: 100%;
            padding: 11px;
            border-radius: 12px;
            background: var(--orange);
            color: #fff;
            border: none;
            font-family: var(--sans);
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: background .15s;
        }
        .btn-login-sidebar:hover { background: var(--orange2); }

        .btn-logout-sidebar {
            width: 100%;
            padding: 9px;
            border-radius: 12px;
            border: 1px solid var(--border);
            background: transparent;
            font-family: var(--sans);
            font-size: 13px;
            color: var(--ink3);
            cursor: pointer;
        }
        .btn-logout-sidebar:hover { background: var(--cream2); }

        .user-avatar-dyn {
            width: 34px; height: 34px;
            border-radius: 50%;
            background: var(--orange);
            color: #fff;
            font-size: 13px;
            font-weight: 600;
            display: flex; align-items: center; justify-content: center;
            flex-shrink: 0;
        }
        /* Star picker đa nhóm */
.star-picker span {
    font-size: 22px;
    cursor: pointer;
    color: #F4A96A;
    transition: transform .1s;
}
.star-picker span:hover { transform: scale(1.2); }

/* Status message */
.status-ok  { background: #D1FAE5; color: #065F46; border: 1px solid #6EE7B7; }
.status-err { background: #FEE2E2; color: #991B1B; border: 1px solid #FCA5A5; }

/* Submit button loading */
.btn-submit:disabled { opacity: .6; cursor: not-allowed; }
.post-menu-btn {
    background: none; border: none; font-size: 18px; cursor: pointer;
    color: var(--ink3); padding: 2px 8px; border-radius: 8px; line-height: 1;
    margin-left: auto;
}
.post-menu-btn:hover { background: var(--cream2); color: var(--ink); }
.post-ctx-menu {
    position: fixed; background: white; border: 1px solid var(--border);
    border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,.12);
    z-index: 600; min-width: 160px; overflow: hidden;
    animation: fadeIn .1s ease;
}
.post-ctx-menu button {
    display: block; width: 100%; padding: 10px 16px; text-align: left;
    background: none; border: none; font-size: 13px; cursor: pointer;
    font-family: var(--sans); color: var(--ink2);
}
.post-ctx-menu button:hover { background: var(--cream2); }
.post-ctx-menu .danger { color: #DC2626; }

.action.reposted { color: #16a34a; }
.action.reposted svg { stroke: #16a34a; }
/* ===== ADMIN ===== */
.admin-tab {
    padding: 8px 16px;
    border: none;
    background: none;
    font-family: var(--sans);
    font-size: 13px;
    cursor: pointer;
    color: var(--ink3);
    border-bottom: 2px solid transparent;
    margin-bottom: -1px;
    transition: all .15s;
}
.admin-tab:hover { color: var(--ink); }
.admin-tab.active {
    color: var(--orange);
    border-bottom-color: var(--orange);
    font-weight: 500;
}
.admin-stat-card {
    background: white;
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    gap: 4px;
}
.admin-stat-num { font-size: 28px; font-weight: 700; color: var(--ink); }
.admin-stat-label { font-size: 12px; color: var(--ink3); }
.admin-table { width:100%; border-collapse:collapse; background:white; border-radius:12px; overflow:hidden; border:1px solid var(--border); font-size:13px; }
.admin-table th { background:var(--cream2); padding:10px 14px; text-align:left; font-weight:500; color:var(--ink2); }
.admin-table td { padding:10px 14px; border-bottom:1px solid var(--border); color:var(--ink); }
.admin-table tr:last-child td { border-bottom:none; }
.admin-table tr:hover td { background:var(--cream2); }
.admin-btn-danger { background:#FEE2E2; color:#DC2626; border:none; padding:5px 12px; border-radius:8px; font-size:12px; cursor:pointer; font-family:var(--sans); }
.admin-btn-danger:hover { background:#DC2626; color:white; }
.admin-btn-primary { background:var(--orange); color:white; border:none; padding:8px 16px; border-radius:10px; font-size:13px; cursor:pointer; font-family:var(--sans); }
    </style>
</head>
<body>

    <div class="app">

        <!-- ===== LEFT SIDEBAR ===== -->
        <aside class="sidebar">
            <div class="logo" onclick="showPage('home')"><span class="logo-dot"></span>foodie</div>
            <nav class="nav">
                <button class="nav-item active" onclick="showPage('home')" id="nav-home">
                    <svg viewBox="0 0 20 20" fill="currentColor"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7A1 1 0 003 11h1v6a1 1 0 001 1h4v-4h2v4h4a1 1 0 001-1v-6h1a1 1 0 00.707-1.707l-7-7z" /></svg>
                    Trang chủ
                </button>
                <button class="nav-item" onclick="showPage('explore')" id="nav-explore">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="9" r="6" /><path d="M15 15l3 3" /></svg>
                    Khám phá
                </button>
                <button class="nav-item" onclick="showPage('recipes')" id="nav-recipes">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                    Công thức
                </button>
                <button class="nav-item" onclick="showPage('map')" id="nav-map">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 11 7 11s7-5.75 7-11c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" /></svg>
                    Bản đồ quán ăn
                </button>
                <button class="nav-item" onclick="showPage('reviews')" id="nav-reviews">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>
                    Review quán
                </button>
                <div class="nav-divider"></div>
                <button class="nav-item" onclick="requireLogin('saved')" id="nav-saved">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 5a2 2 0 012-2h6a2 2 0 012 2v14l-5-3-5 3V5z" /></svg>
                    Đã lưu
                </button>
                <button class="nav-item" onclick="requireLogin('profile')" id="nav-profile">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                    Hồ sơ của tôi
                </button>
                <div id="nav-admin-wrap" style="display:none;">
                    <div class="nav-divider"></div>
                    <button class="nav-item" onclick="requireLogin('admin')" id="nav-admin"
                            style="color:var(--red);";">
                        <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z" clip-rule="evenodd"/></svg>
                        Quản trị
                    </button>
                </div>
                <button class="nav-item" onclick="requireLogin('write')" id="nav-write" style="margin-top:8px;background:var(--orange-pale);color:var(--orange);border:1px solid #F4C4A0;">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 5v10M5 10h10" /></svg>
                    Đăng bài mới
                </button>
                <!-- Admin sidebar panel (chỉ hiện khi ở trang admin) -->
            <div id="admin-nav-panel" style="display:none;margin-top:8px;">
                <div class="nav-divider"></div>
                <div style="font-size:11px;font-weight:600;color:var(--ink4);text-transform:uppercase;letter-spacing:.08em;padding:4px 12px 8px;">Quản trị hệ thống</div>
                <button class="nav-item" onclick="adminSwitchTab('stats')"       id="anav-stats">📊 Thống kê</button>
                <button class="nav-item" onclick="adminSwitchTab('users')"       id="anav-users">👥 Người dùng</button>
                <button class="nav-item" onclick="adminSwitchTab('posts')"       id="anav-posts">📝 Bài viết</button>
                <button class="nav-item" onclick="adminSwitchTab('restaurants')" id="anav-restaurants">🏪 Nhà hàng</button>
                <div class="nav-divider"></div>
                <button class="nav-item" onclick="showPage('home')" style="color:var(--ink3);font-size:13px;">← Quay lại</button>
            </div>
            </nav>
            <div class="sidebar-bottom">
                <!-- Khách chưa đăng nhập -->
                <div id="sidebar-guest">
                    <button class="btn-login-sidebar" onclick="openAuthModal('login')">Đăng nhập</button>
                </div>
                <!-- Đã đăng nhập -->
                <div id="sidebar-user" style="display:none;">
                    <div class="user-chip" onclick="requireLogin('profile')" style="cursor:pointer;">
                        <div class="user-avatar-dyn" id="sidebar-avatar">?</div>
                        <div>
                            <div class="user-name" id="sidebar-name">...</div>
                            <div class="user-handle" id="sidebar-handle">@...</div>
                        </div>
                    </div>
                    <button class="btn-logout-sidebar" onclick="doLogout()">Đăng xuất</button>
                </div>
            </div>
        </aside>

        <!-- ===== MAIN CONTENT ===== -->
        <main style="border-right:1px solid var(--border);min-height:100vh;overflow-y:auto;">
            <!-- PAGE: HOME -->
            <div class="page active" id="page-home">
                <div class="feed-header">
    <div class="feed-tabs">
    <div class="feed-tab active" data-type="foryou">Dành cho bạn</div>
    <div class="feed-tab" data-type="following">Đang theo dõi</div>
    <div class="feed-tab" data-type="recipe">Công thức mới</div>
    <div class="feed-tab" data-type="review">Review nổi bật</div>
</div>
                </div>
                <div class="compose-box" id="compose-box" style="display:none;">
                    <div class="compose-avatar" id="compose-avatar-initials">NT</div>
                    <div class="compose-input">
                        <input placeholder="Chia sẻ công thức, review quán ăn hoặc địa điểm…" />
                        <div class="compose-divider"></div>
                        <div class="compose-actions">
                            <button class="compose-btn-icon" onclick="showPage('write')">
                                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="12" height="10" rx="2" /><circle cx="5.5" cy="6" r="1.5" /><path d="M2 10l3-3 3 3 2-2 4 4" /></svg>
                                Ảnh / Video
                            </button>
                            <button class="compose-btn-icon" onclick="showPage('write')">
                                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 4h8M4 8h6M4 12h4" /></svg>
                                Công thức
                            </button>
                            <button class="compose-btn-icon" onclick="showPage('write')">
                                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 1.5a5 5 0 00-5 5c0 3.75 5 8 5 8s5-4.25 5-8a5 5 0 00-5-5zm0 6.5a1.5 1.5 0 110-3 1.5 1.5 0 010 3z" /></svg>
                                Địa điểm
                            </button>
                            <button class="compose-post" onclick="showPage('write')">Đăng</button>
                        </div>
                    </div>
                </div>

               <!-- Feed container – JS sẽ inject bài thật vào đây -->
<div id="feed-container">
    <div id="feed-loading" style="padding:40px;text-align:center;color:var(--ink3);font-size:14px;">
        Đang tải bài viết…
    </div>
</div>
            </div><!-- đóng #page-home -->

            <!-- PAGE: EXPLORE -->
            <div class="page" id="page-explore">
                <div class="page-header">
                    <div class="page-title">Khám phá</div>
                    <div class="page-subtitle">Tìm kiếm món ăn, công thức, quán ăn yêu thích</div>
                </div>
               <div class="big-search">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="9" r="6" /><path d="M15 15l3 3" /></svg>
                    <input id="explore-search-input" placeholder="Tìm kiếm món ăn, quán, nguyên liệu, địa điểm…"
                           onkeydown="if(event.key==='Enter') doSearch(this.value)"
                           oninput="onSearchInput(this.value)" />
                </div>
                <div id="search-results-container" style="display:none;padding:0 0 20px;"></div>
                <div style="padding:0 28px 14px;font-family:var(--serif);font-size:17px;font-weight:500;color:var(--ink);">Danh mục</div>
                <div class="category-grid">
                    <div class="category-card cat1" onclick="showPage('recipes')"><div class="cat-emoji">🍜</div><div class="cat-name">Món nước</div><div class="cat-count">2.4k công thức</div></div>
                    <div class="category-card cat2" onclick="showPage('recipes')"><div class="cat-emoji">🥗</div><div class="cat-name">Món chay</div><div class="cat-count">1.8k công thức</div></div>
                    <div class="category-card cat3" onclick="showPage('recipes')"><div class="cat-emoji">🍱</div><div class="cat-name">Cơm & lúa</div><div class="cat-count">3.1k công thức</div></div>
                    <div class="category-card cat4" onclick="showPage('recipes')"><div class="cat-emoji">🦐</div><div class="cat-name">Hải sản</div><div class="cat-count">920 công thức</div></div>
                    <div class="category-card cat5" onclick="showPage('recipes')"><div class="cat-emoji">🍰</div><div class="cat-name">Tráng miệng</div><div class="cat-count">1.2k công thức</div></div>
                    <div class="category-card cat6" onclick="showPage('recipes')"><div class="cat-emoji">🥤</div><div class="cat-name">Đồ uống</div><div class="cat-count">680 công thức</div></div>
                </div>
                <div class="section-title">Đang thịnh hành hôm nay</div>
                <div class="explore-grid">
                    <div class="explore-card" onclick="openModal('post1')"><div class="explore-card-img img-warm">🍜</div><div class="explore-card-body"><div class="explore-card-title">Bún bò Huế chuẩn vị mẹ nấu</div><div class="explore-card-meta">@minhtucooks · 248 ❤️</div></div></div>
                    <div class="explore-card" onclick="showPage('reviews')"><div class="explore-card-img img-green">🥖</div><div class="explore-card-body"><div class="explore-card-title">Bánh mì Phượng – Hội An</div><div class="explore-card-meta">@linhfoodie · ★★★★★</div></div></div>
                    <div class="explore-card"><div class="explore-card-img img-blue">🎥</div><div class="explore-card-body"><div class="explore-card-title">Tour ẩm thực Đà Nẵng</div><div class="explore-card-meta">@khoastreet · 532 ❤️</div></div></div>
                    <div class="explore-card"><div class="explore-card-img img-red">🥟</div><div class="explore-card-body"><div class="explore-card-title">Chả giò tôm thịt giòn lâu</div><div class="explore-card-meta">@phuonglinheats · 1.4k ❤️</div></div></div>
                    <div class="explore-card"><div class="explore-card-img img-purple">🍮</div><div class="explore-card-body"><div class="explore-card-title">Bánh flan mềm tan đơn giản</div><div class="explore-card-meta">@bakedbyvan · 876 ❤️</div></div></div>
                    <div class="explore-card"><div class="explore-card-img img-yellow">☕</div><div class="explore-card-body"><div class="explore-card-title">Cà phê trứng Hà Nội</div><div class="explore-card-meta">@hanoidrinks · 704 ❤️</div></div></div>
                </div>
            </div>

            <!-- PAGE: RECIPES -->
            <div class="page" id="page-recipes">
                <div class="page-header"><div class="page-title">Công thức nấu ăn</div><div class="page-subtitle">Khám phá hàng nghìn công thức từ cộng đồng</div></div>
                <div class="recipe-filters">
                    <span class="pill active">Tất cả</span>
                    <span class="pill">Dễ làm</span>
                    <span class="pill">Dưới 30 phút</span>
                    <span class="pill">Món chay</span>
                    <span class="pill">Miền Bắc</span>
                    <span class="pill">Miền Trung</span>
                    <span class="pill">Miền Nam</span>
                    <span class="pill">Món tráng miệng</span>
                </div>
                <div class="recipe-grid">
                    <div class="recipe-card" onclick="openModal('post1')">
                        <div class="recipe-card-img img-warm">🍜</div>
                        <div class="recipe-card-body">
                            <div class="recipe-card-title">Bún bò Huế chuẩn vị</div>
                            <div class="recipe-card-meta"><span>⏱ 3 giờ</span><span>👤 4 người</span><span>🔥 Trung bình</span></div>
                            <div class="recipe-card-author"><div class="recipe-mini-avatar av1">MT</div><span class="recipe-author-name">@minhtucooks</span></div>
                            <div class="recipe-stats">
                                <span class="recipe-stat"><svg viewBox="0 0 16 16" fill="#E63946"><path d="M8 14s-5-3.5-5-7a4 4 0 018 0 4 4 0 018 0c0 3.5-5 7-5 7z" /></svg>248</span>
                                <span class="recipe-stat"><svg viewBox="0 0 16 16" fill="none" stroke="#7A6F62" stroke-width="1.5"><path d="M5 4a2 2 0 012-2h4a2 2 0 012 2v12l-4-2.4L5 16V4z" /></svg>89</span>
                            </div>
                            <span class="recipe-tag">Miền Trung</span>
                        </div>
                    </div>
                    <div class="recipe-card">
                        <div class="recipe-card-img img-red">🥟</div>
                        <div class="recipe-card-body">
                            <div class="recipe-card-title">Chả giò tôm thịt giòn lâu</div>
                            <div class="recipe-card-meta"><span>⏱ 45 phút</span><span>👤 6 người</span><span>🔥 Dễ</span></div>
                            <div class="recipe-card-author"><div class="recipe-mini-avatar av4">PL</div><span class="recipe-author-name">@phuonglinheats</span></div>
                            <div class="recipe-stats"><span class="recipe-stat"><svg viewBox="0 0 16 16" fill="#E63946"><path d="M8 14s-5-3.5-5-7a4 4 0 018 0 4 4 0 018 0c0 3.5-5 7-5 7z" /></svg>1.4k</span><span class="recipe-stat"><svg viewBox="0 0 16 16" fill="none" stroke="#7A6F62" stroke-width="1.5"><path d="M5 4a2 2 0 012-2h4a2 2 0 012 2v12l-4-2.4L5 16V4z" /></svg>342</span></div>
                            <span class="recipe-tag">Miền Nam</span>
                        </div>
                    </div>
                    <div class="recipe-card">
                        <div class="recipe-card-img img-purple">🍮</div>
                        <div class="recipe-card-body">
                            <div class="recipe-card-title">Bánh flan mềm tan</div>
                            <div class="recipe-card-meta"><span>⏱ 1 giờ</span><span>👤 8 người</span><span>🔥 Dễ</span></div>
                            <div class="recipe-card-author"><div class="recipe-mini-avatar av5">BV</div><span class="recipe-author-name">@bakedbyvan</span></div>
                            <div class="recipe-stats"><span class="recipe-stat"><svg viewBox="0 0 16 16" fill="#E63946"><path d="M8 14s-5-3.5-5-7a4 4 0 018 0 4 4 0 018 0c0 3.5-5 7-5 7z" /></svg>876</span><span class="recipe-stat"><svg viewBox="0 0 16 16" fill="none" stroke="#7A6F62" stroke-width="1.5"><path d="M5 4a2 2 0 012-2h4a2 2 0 012 2v12l-4-2.4L5 16V4z" /></svg>201</span></div>
                            <span class="recipe-tag">Tráng miệng</span>
                        </div>
                    </div>
                    <div class="recipe-card">
                        <div class="recipe-card-img img-yellow">☕</div>
                        <div class="recipe-card-body">
                            <div class="recipe-card-title">Cà phê trứng Hà Nội</div>
                            <div class="recipe-card-meta"><span>⏱ 20 phút</span><span>👤 2 người</span><span>🔥 Dễ</span></div>
                            <div class="recipe-card-author"><div class="recipe-mini-avatar av6">HD</div><span class="recipe-author-name">@hanoidrinks</span></div>
                            <div class="recipe-stats"><span class="recipe-stat"><svg viewBox="0 0 16 16" fill="#E63946"><path d="M8 14s-5-3.5-5-7a4 4 0 018 0 4 4 0 018 0c0 3.5-5 7-5 7z" /></svg>704</span><span class="recipe-stat"><svg viewBox="0 0 16 16" fill="none" stroke="#7A6F62" stroke-width="1.5"><path d="M5 4a2 2 0 012-2h4a2 2 0 012 2v12l-4-2.4L5 16V4z" /></svg>156</span></div>
                            <span class="recipe-tag">Đồ uống</span>
                        </div>
                    </div>
                    <div class="recipe-card">
                        <div class="recipe-card-img img-green">🥗</div>
                        <div class="recipe-card-body">
                            <div class="recipe-card-title">Gỏi cuốn tôm thịt tươi</div>
                            <div class="recipe-card-meta"><span>⏱ 30 phút</span><span>👤 4 người</span><span>🔥 Dễ</span></div>
                            <div class="recipe-card-author"><div class="recipe-mini-avatar av2">LH</div><span class="recipe-author-name">@linhfoodie</span></div>
                            <div class="recipe-stats"><span class="recipe-stat"><svg viewBox="0 0 16 16" fill="#E63946"><path d="M8 14s-5-3.5-5-7a4 4 0 018 0 4 4 0 018 0c0 3.5-5 7-5 7z" /></svg>521</span><span class="recipe-stat"><svg viewBox="0 0 16 16" fill="none" stroke="#7A6F62" stroke-width="1.5"><path d="M5 4a2 2 0 012-2h4a2 2 0 012 2v12l-4-2.4L5 16V4z" /></svg>178</span></div>
                            <span class="recipe-tag">Miền Nam</span>
                        </div>
                    </div>
                    <div class="recipe-card">
                        <div class="recipe-card-img img-blue">🍲</div>
                        <div class="recipe-card-body">
                            <div class="recipe-card-title">Lẩu thái hải sản đậm vị</div>
                            <div class="recipe-card-meta"><span>⏱ 1.5 giờ</span><span>👤 5 người</span><span>🔥 Trung bình</span></div>
                            <div class="recipe-card-author"><div class="recipe-mini-avatar av3">KT</div><span class="recipe-author-name">@khoastreet</span></div>
                            <div class="recipe-stats"><span class="recipe-stat"><svg viewBox="0 0 16 16" fill="#E63946"><path d="M8 14s-5-3.5-5-7a4 4 0 018 0 4 4 0 018 0c0 3.5-5 7-5 7z" /></svg>392</span><span class="recipe-stat"><svg viewBox="0 0 16 16" fill="none" stroke="#7A6F62" stroke-width="1.5"><path d="M5 4a2 2 0 012-2h4a2 2 0 012 2v12l-4-2.4L5 16V4z" /></svg>134</span></div>
                            <span class="recipe-tag">Hải sản</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- PAGE: MAP -->
            <div class="page" id="page-map">
                <div class="map-page" style="height:100vh;">
                    <div class="map-search-bar">
                        <input placeholder="Tìm quán ăn, địa chỉ, loại ẩm thực…" />
                        <button class="map-filter-btn active">Gần tôi</button>
                        <button class="map-filter-btn">Đang mở</button>
                        <button class="map-filter-btn">★ 4.5+</button>
                        <button class="map-filter-btn">Giá rẻ</button>
                    </div>
                    <div class="map-content" style="height:calc(100vh - 57px);">
                        <div class="map-list">
                            <div class="map-list-header">12 quán ăn gần bạn</div>
                            <div class="map-resto-card active">
                                <div class="map-resto-thumb rt1">🍜</div>
                                <div class="map-resto-info">
                                    <div class="map-resto-name">Phở Hà Nội 1946</div>
                                    <div class="map-resto-addr">42 Lý Thường Kiệt, Q.Hoàn Kiếm</div>
                                    <div class="map-resto-tags"><span class="map-tag">Phở</span><span class="map-tag">Bún</span><span class="map-tag">Đang mở</span></div>
                                    <div class="map-resto-rating"><span style="font-size:12px;color:#F4A96A;">★★★★★</span><span style="font-size:11px;color:var(--ink3);margin-left:4px;">4.8 · 320m</span></div>
                                </div>
                            </div>
                            <div class="map-resto-card">
                                <div class="map-resto-thumb rt2">🥗</div>
                                <div class="map-resto-info">
                                    <div class="map-resto-name">Cơm Niêu Sài Gòn</div>
                                    <div class="map-resto-addr">78 Nguyễn Trãi, Q.1</div>
                                    <div class="map-resto-tags"><span class="map-tag">Cơm</span><span class="map-tag">Miền Nam</span><span class="map-tag">Đang mở</span></div>
                                    <div class="map-resto-rating"><span style="font-size:12px;color:#F4A96A;">★★★★</span><span style="font-size:11px;color:var(--ink3);margin-left:4px;">4.6 · 550m</span></div>
                                </div>
                            </div>
                            <div class="map-resto-card">
                                <div class="map-resto-thumb rt3">☕</div>
                                <div class="map-resto-info">
                                    <div class="map-resto-name">The Coffee House</div>
                                    <div class="map-resto-addr">156 Pasteur, Q.3</div>
                                    <div class="map-resto-tags"><span class="map-tag">Cà phê</span><span class="map-tag">Bánh ngọt</span></div>
                                    <div class="map-resto-rating"><span style="font-size:12px;color:#F4A96A;">★★★★</span><span style="font-size:11px;color:var(--ink3);margin-left:4px;">4.5 · 780m</span></div>
                                </div>
                            </div>
                            <div class="map-resto-card">
                                <div class="map-resto-thumb rt4">🦐</div>
                                <div class="map-resto-info">
                                    <div class="map-resto-name">Hải Sản Tươi Sống Biển Đông</div>
                                    <div class="map-resto-addr">24 Trần Phú, Q.Hải Châu</div>
                                    <div class="map-resto-tags"><span class="map-tag">Hải sản</span><span class="map-tag">Lẩu</span></div>
                                    <div class="map-resto-rating"><span style="font-size:12px;color:#F4A96A;">★★★★★</span><span style="font-size:11px;color:var(--ink3);margin-left:4px;">4.9 · 1.2km</span></div>
                                </div>
                            </div>
                            <div class="map-resto-card">
                                <div class="map-resto-thumb rt1">🍱</div>
                                <div class="map-resto-info">
                                    <div class="map-resto-name">Cơm tấm Ba Ghiền</div>
                                    <div class="map-resto-addr">84 Đặng Văn Bi, Thủ Đức</div>
                                    <div class="map-resto-tags"><span class="map-tag">Cơm tấm</span><span class="map-tag">Sườn</span></div>
                                    <div class="map-resto-rating"><span style="font-size:12px;color:#F4A96A;">★★★★</span><span style="font-size:11px;color:var(--ink3);margin-left:4px;">4.7 · 1.5km</span></div>
                                </div>
                            </div>
                        </div>
                        <!-- Map view -->
                        <div class="map-view">
                            <svg style="position:absolute;top:0;left:0;width:100%;height:100%;opacity:.25" viewBox="0 0 700 500" preserveAspectRatio="none">
                                <line x1="0" y1="100" x2="700" y2="100" stroke="#0F6E56" stroke-width="1" />
                                <line x1="0" y1="200" x2="700" y2="200" stroke="#0F6E56" stroke-width="1" />
                                <line x1="0" y1="300" x2="700" y2="300" stroke="#0F6E56" stroke-width="1" />
                                <line x1="0" y1="400" x2="700" y2="400" stroke="#0F6E56" stroke-width="1" />
                                <line x1="140" y1="0" x2="140" y2="500" stroke="#0F6E56" stroke-width="1" />
                                <line x1="280" y1="0" x2="280" y2="500" stroke="#0F6E56" stroke-width="1" />
                                <line x1="420" y1="0" x2="420" y2="500" stroke="#0F6E56" stroke-width="1" />
                                <line x1="560" y1="0" x2="560" y2="500" stroke="#0F6E56" stroke-width="1" />
                            </svg>
                            <svg style="position:absolute;top:0;left:0;width:100%;height:100%" viewBox="0 0 700 500">
                                <g><circle cx="300" cy="220" r="20" fill="#C85A1E" opacity=".9" /><text x="300" y="226" text-anchor="middle" font-size="18">🍜</text></g>
                                <g><circle cx="430" cy="160" r="20" fill="#2D6A4F" opacity=".9" /><text x="430" y="166" text-anchor="middle" font-size="18">🥗</text></g>
                                <g><circle cx="200" cy="310" r="20" fill="#457B9D" opacity=".9" /><text x="200" y="316" text-anchor="middle" font-size="18">☕</text></g>
                                <g><circle cx="520" cy="280" r="20" fill="#E76F51" opacity=".9" /><text x="520" y="286" text-anchor="middle" font-size="18">🦐</text></g>
                                <g><circle cx="380" cy="360" r="20" fill="#BA7517" opacity=".9" /><text x="380" y="366" text-anchor="middle" font-size="18">🍱</text></g>
                                <circle cx="360" cy="250" r="10" fill="#4361EE" opacity=".95" />
                                <circle cx="360" cy="250" r="20" fill="#4361EE" opacity=".18" />
                            </svg>
                            <div class="map-popup">
                                <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
                                    <div style="width:40px;height:40px;border-radius:10px;background:linear-gradient(135deg,#FDEBD0,#F4A96A);display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">🍜</div>
                                    <div>
                                        <div class="map-popup-name">Phở Hà Nội 1946</div>
                                        <div class="map-popup-addr">42 Lý Thường Kiệt · Mở đến 22:00 · ★★★★★ 4.8</div>
                                    </div>
                                </div>
                                <div class="map-popup-actions">
                                    <a class="map-popup-btn secondary" href="https://maps.google.com" target="_blank">Xem trên Maps</a>
                                    <a class="map-popup-btn primary" href="https://maps.google.com/?q=directions" target="_blank">Chỉ đường ↗</a>
                                    <button class="map-popup-btn secondary" onclick="showPage('reviews')" style="flex:0.7;">Review</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- PAGE: REVIEWS -->
            <div class="page" id="page-reviews">
                <div class="review-hero">
                    <div class="page-title">Review quán ăn</div>
                    <div class="page-subtitle" style="margin-top:4px;">Đánh giá thực từ cộng đồng FoodThread</div>
                    <div class="review-search">
                        <input placeholder="Tên quán, món ăn, địa điểm, khu vực…" />
                        <button>Tìm kiếm</button>
                    </div>
                </div>
                <div class="review-filters-bar">
                    <span class="pill active">Tất cả</span>
                    <span class="pill">★★★★★ 5 sao</span>
                    <span class="pill">Gần tôi</span>
                    <span class="pill">Đang mở</span>
                    <span class="pill">Giá rẻ &lt; 50k</span>
                    <span class="pill">Nhà hàng</span>
                    <span class="pill">Quán vỉa hè</span>
                </div>
                <div class="review-list">
                    <div class="review-item" onclick="openModal('post2')">
                        <div class="review-thumb img-warm">🥖</div>
                        <div class="review-content">
                            <div class="review-item-header"><div><div class="review-item-name">Bánh mì Phượng</div><div class="review-item-cuisine">Bánh mì · Hội An, Quảng Nam</div></div><div style="text-align:right"><div style="font-size:14px;color:#F4A96A;font-weight:500;">★★★★★ 5.0</div><div class="review-price">15.000 – 30.000đ</div></div></div>
                            <div class="review-addr-row"><svg width="12" height="12" viewBox="0 0 16 16" fill="#7A6F62"><path d="M8 1a5.5 5.5 0 00-5.5 5.5c0 4 5.5 8.5 5.5 8.5S13.5 10.5 13.5 6.5A5.5 5.5 0 008 1zm0 7.5a2 2 0 110-4 2 2 0 010 4z" /></svg><span class="review-addr">2B Phan Chu Trinh, Hội An</span><span class="review-open">Đang mở · 6:30–21:00</span><a class="review-maps-link" href="https://maps.google.com" target="_blank">Mở Maps ↗</a></div>
                            <div class="review-tags"><span class="review-tag">Iconic</span><span class="review-tag">Giá rẻ</span><span class="review-tag">Xếp hàng</span><span class="review-tag">Du lịch</span></div>
                        </div>
                    </div>
                    <div class="review-item">
                        <div class="review-thumb img-green">🍱</div>
                        <div class="review-content">
                            <div class="review-item-header"><div><div class="review-item-name">Cơm tấm Ba Ghiền</div><div class="review-item-cuisine">Cơm tấm · Thủ Đức, TP.HCM</div></div><div style="text-align:right"><div style="font-size:14px;color:#F4A96A;font-weight:500;">★★★★☆ 4.7</div><div class="review-price">40.000 – 70.000đ</div></div></div>
                            <div class="review-addr-row"><svg width="12" height="12" viewBox="0 0 16 16" fill="#7A6F62"><path d="M8 1a5.5 5.5 0 00-5.5 5.5c0 4 5.5 8.5 5.5 8.5S13.5 10.5 13.5 6.5A5.5 5.5 0 008 1zm0 7.5a2 2 0 110-4 2 2 0 010 4z" /></svg><span class="review-addr">84 Đặng Văn Bi, Thủ Đức</span><span class="review-open">Đang mở · 7:00–22:00</span><a class="review-maps-link" href="https://maps.google.com" target="_blank">Mở Maps ↗</a></div>
                            <div class="review-tags"><span class="review-tag">Truyền thống</span><span class="review-tag">Sườn non</span><span class="review-tag">Bì chả</span></div>
                        </div>
                    </div>
                    <div class="review-item">
                        <div class="review-thumb img-blue">🦐</div>
                        <div class="review-content">
                            <div class="review-item-header"><div><div class="review-item-name">Hải Sản Tươi Sống Biển Đông</div><div class="review-item-cuisine">Hải sản · Hải Châu, Đà Nẵng</div></div><div style="text-align:right"><div style="font-size:14px;color:#F4A96A;font-weight:500;">★★★★★ 4.9</div><div class="review-price">150.000 – 500.000đ</div></div></div>
                            <div class="review-addr-row"><svg width="12" height="12" viewBox="0 0 16 16" fill="#7A6F62"><path d="M8 1a5.5 5.5 0 00-5.5 5.5c0 4 5.5 8.5 5.5 8.5S13.5 10.5 13.5 6.5A5.5 5.5 0 008 1zm0 7.5a2 2 0 110-4 2 2 0 010 4z" /></svg><span class="review-addr">24 Trần Phú, Hải Châu, Đà Nẵng</span><span class="review-open">Đang mở · 10:00–22:30</span><a class="review-maps-link" href="https://maps.google.com" target="_blank">Mở Maps ↗</a></div>
                            <div class="review-tags"><span class="review-tag">Tươi sống</span><span class="review-tag">View biển</span><span class="review-tag">Nhà hàng</span></div>
                        </div>
                    </div>
                    <div class="review-item">
                        <div class="review-thumb img-red">🍜</div>
                        <div class="review-content">
                            <div class="review-item-header"><div><div class="review-item-name">Phở Hà Nội 1946</div><div class="review-item-cuisine">Phở · Hoàn Kiếm, Hà Nội</div></div><div style="text-align:right"><div style="font-size:14px;color:#F4A96A;font-weight:500;">★★★★★ 4.8</div><div class="review-price">50.000 – 80.000đ</div></div></div>
                            <div class="review-addr-row"><svg width="12" height="12" viewBox="0 0 16 16" fill="#7A6F62"><path d="M8 1a5.5 5.5 0 00-5.5 5.5c0 4 5.5 8.5 5.5 8.5S13.5 10.5 13.5 6.5A5.5 5.5 0 008 1zm0 7.5a2 2 0 110-4 2 2 0 010 4z" /></svg><span class="review-addr">42 Lý Thường Kiệt, Hoàn Kiếm</span><span class="review-open">Đang mở · 6:00–22:00</span><a class="review-maps-link" href="https://maps.google.com" target="_blank">Mở Maps ↗</a></div>
                            <div class="review-tags"><span class="review-tag">Truyền thống</span><span class="review-tag">Sáng sớm</span><span class="review-tag">Đặc sản HN</span></div>
                        </div>
                    </div>
                    <div class="review-item">
                        <div class="review-thumb img-yellow">☕</div>
                        <div class="review-content">
                            <div class="review-item-header"><div><div class="review-item-name">Cà phê Nhân</div><div class="review-item-cuisine">Cà phê trứng · Hoàn Kiếm, Hà Nội</div></div><div style="text-align:right"><div style="font-size:14px;color:#F4A96A;font-weight:500;">★★★★☆ 4.6</div><div class="review-price">30.000 – 60.000đ</div></div></div>
                            <div class="review-addr-row"><svg width="12" height="12" viewBox="0 0 16 16" fill="#7A6F62"><path d="M8 1a5.5 5.5 0 00-5.5 5.5c0 4 5.5 8.5 5.5 8.5S13.5 10.5 13.5 6.5A5.5 5.5 0 008 1zm0 7.5a2 2 0 110-4 2 2 0 010 4z" /></svg><span class="review-addr">39 Hàng Hành, Hoàn Kiếm</span><span class="review-closed">Đóng cửa · Mở lúc 7:00</span><a class="review-maps-link" href="https://maps.google.com" target="_blank">Mở Maps ↗</a></div>
                            <div class="review-tags"><span class="review-tag">Cà phê trứng</span><span class="review-tag">Retro</span><span class="review-tag">Iconic HN</span></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- PAGE: SAVED -->
            <div class="page" id="page-saved">
                <div class="page-header"><div class="page-title">Đã lưu</div><div class="page-subtitle">Bộ sưu tập công thức và quán ăn của bạn</div></div>
                <div class="saved-tabs">
                    <div class="saved-tab active">Tất cả (18)</div>
                    <div class="saved-tab">Công thức (12)</div>
                    <div class="saved-tab">Quán ăn (4)</div>
                    <div class="saved-tab">Bài viết (2)</div>
                </div>
               <div class="saved-grid" id="saved-grid-real">
                    <div style="padding:32px;text-align:center;color:var(--ink3);">Đang tải…</div>
                </div>
            </div>

            <!-- PAGE: PROFILE -->
            <div class="page" id="page-profile">
                <div class="profile-cover" id="profile-cover-bg"></div>
                <div class="profile-info">
                    <div class="profile-avatar-wrap">
                        <div class="profile-big-avatar" id="profile-big-avatar">?</div>
                        <button class="profile-edit-btn" onclick="openEditProfileModal()">Chỉnh sửa hồ sơ</button>
                    </div>
                    <div class="profile-name" id="profile-name">—</div>
                    <div class="profile-handle" id="profile-handle">@— · —</div>
                    <div class="profile-bio" id="profile-bio" style="color:var(--ink3);font-style:italic;">Chưa có giới thiệu.</div>
                    <div class="profile-stats">
                        <div class="profile-stat"><div class="profile-stat-num" id="stat-posts">0</div><div class="profile-stat-label">Bài đăng</div></div>
                        <div class="profile-stat"><div class="profile-stat-num" id="stat-followers">0</div><div class="profile-stat-label">Người theo dõi</div></div>
                        <div class="profile-stat"><div class="profile-stat-num" id="stat-following">0</div><div class="profile-stat-label">Đang theo dõi</div></div>
                    </div>
                </div>
                <div class="profile-tabs">
                    <div class="profile-tab active" onclick="switchProfileTab(this,'all')">Bài đăng</div>
                    <div class="profile-tab" onclick="switchProfileTab(this,'recipe')">Công thức</div>
                    <div class="profile-tab" onclick="switchProfileTab(this,'review')">Review</div>
                    <div class="profile-tab" onclick="switchProfileTab(this,'location')">Địa điểm</div>
                    <div class="profile-tab" onclick="switchProfileTab(this,'repost')">🔁 Đăng lại</div>
                </div>
                <div class="profile-posts-grid" id="profile-posts-grid">
                    <div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--ink3);font-size:14px;">Đang tải bài viết…</div>
                </div>
            </div>

            <!-- MODAL: EDIT PROFILE -->
            <div class="modal-overlay" id="edit-profile-modal" onclick="closeEditProfileModal(event)">
                <div class="modal" style="max-width:480px;" onclick="event.stopPropagation()">
                    <div class="modal-close" onclick="closeEditProfileModal()">✕</div>
                    <div class="modal-content" style="padding:24px;">
                        <div style="font-family:var(--serif);font-size:20px;font-weight:700;color:var(--ink);margin-bottom:18px;">Chỉnh sửa hồ sơ</div>
                        <div id="edit-msg" class="auth-msg" style="margin-bottom:12px;"></div>
                        <div class="write-form">
                            <div>
                                <div class="write-label">Họ và tên</div>
                                <input class="write-input" id="edit-fullname" placeholder="Tên hiển thị của bạn" />
                            </div>
                            <div>
                                <div class="write-label">Giới thiệu bản thân</div>
                                <textarea class="write-textarea" id="edit-bio" placeholder="Mô tả ngắn về bạn, sở thích ẩm thực…" style="min-height:80px;"></textarea>
                            </div>
                            <div style="display:flex;gap:10px;margin-top:8px;">
                                <button class="btn-cancel" onclick="closeEditProfileModal()" style="flex:1;">Huỷ</button>
                                <button class="btn-submit" onclick="saveEditProfile()" style="flex:2;">Lưu thay đổi</button>
                            </div>
                        </div>
                </div>
            </div>
        </div><!-- đóng #page-profile -->

            <!-- PAGE: ADMIN -->
            <div class="page" id="page-admin">
                <div style="padding:24px;">
                    <!-- Tabs -->
                    <div style="display:flex;gap:8px;margin-bottom:20px;border-bottom:1px solid var(--border);padding-bottom:0;">
                        <button class="admin-tab active" data-tab="stats"       onclick="adminSwitchTab('stats')"       id="atab-stats">📊 Thống kê</button>
                        <button class="admin-tab"        data-tab="users"       onclick="adminSwitchTab('users')"       id="atab-users">👥 Người dùng</button>
                        <button class="admin-tab"        data-tab="posts"       onclick="adminSwitchTab('posts')"       id="atab-posts">📝 Bài viết</button>
                        <button class="admin-tab"        data-tab="restaurants" onclick="adminSwitchTab('restaurants')" id="atab-restaurants">🏪 Nhà hàng</button>
                    </div>
                    <!-- Content -->
                    <div id="admin-main-content">
                        <div style="padding:40px;text-align:center;color:var(--ink3);">Đang tải…</div>
                    </div>
                </div>
            </div><!-- đóng #page-admin -->

        </main><!-- đóng <main> -->

        <!-- PAGE: WRITE (nằm ngoài main, như 1 overlay page) -->
      <div id="page-write" style="display:none;position:fixed;inset:0;z-index:500;background:rgba(0,0,0,0.5);overflow-y:auto;">
    <div class="write-page" style="max-width:660px;margin:40px auto;padding:28px;background:#faf8f4;border-radius:20px;position:relative;">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
    <div class="write-header" style="margin:0;">Đăng bài mới</div>
    <button onclick="showPage('home')" style="background:none;border:none;font-size:22px;cursor:pointer;color:var(--ink3);padding:4px 8px;">✕</button>
</div>
                <div class="write-sub">Chia sẻ công thức, review quán hoặc đánh dấu địa điểm yêu thích</div>
                <div class="write-type-grid">
                    <div class="write-type-btn active" onclick="selectType(this,'recipe')"><div class="write-type-icon">📋</div><div class="write-type-label">Công thức</div></div>
                    <div class="write-type-btn" onclick="selectType(this,'photo')"><div class="write-type-icon">📸</div><div class="write-type-label">Ảnh/Bài viết</div></div>
                    <div class="write-type-btn" onclick="selectType(this,'review')"><div class="write-type-icon">⭐</div><div class="write-type-label">Review quán</div></div>
                    <div class="write-type-btn" onclick="selectType(this,'location')"><div class="write-type-icon">📍</div><div class="write-type-label">Địa điểm</div></div>
                </div>

                <!-- FORM: Công thức / Ảnh / Địa điểm -->
                <div class="write-form" id="write-form-recipe">
                    <div><div class="write-label">Tiêu đề *</div><input id="wr-title" class="write-input" placeholder="Ví dụ: Bún bò Huế chuẩn vị mẹ nấu" /></div>
                    <div><div class="write-label">Mô tả / Nội dung</div><textarea id="wr-content" class="write-textarea" placeholder="Chia sẻ đôi điều về món ăn hay địa điểm này…"></textarea></div>
                    <div id="wr-recipe-extra">
                        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
                            <div><div class="write-label">Thời gian nấu</div><input id="wr-cook-time" class="write-input" placeholder="Ví dụ: 1 giờ" /></div>
                            <div><div class="write-label">Khẩu phần</div><input id="wr-servings" class="write-input" placeholder="Số người" /></div>
                            <div><div class="write-label">Độ khó</div>
                                <select id="wr-difficulty" class="write-input">
                                    <option value="Dễ">Dễ</option>
                                    <option value="Trung bình">Trung bình</option>
                                    <option value="Khó">Khó</option>
                                </select>
                            </div>
                        </div>
                        <div><div class="write-label">Nguyên liệu <span style="font-size:11px;color:var(--ink4);">(mỗi dòng 1 nguyên liệu)</span></div><textarea id="wr-ingredients" class="write-textarea" placeholder="500g thịt bò&#10;2 cây sả…" style="min-height:80px;"></textarea></div>
                        <div><div class="write-label">Các bước thực hiện <span style="font-size:11px;color:var(--ink4);">(mỗi dòng 1 bước)</span></div><textarea id="wr-steps" class="write-textarea" placeholder="Hầm xương 3 tiếng…&#10;Ướp thịt 30 phút…" style="min-height:120px;"></textarea></div>
                    </div>
                    <div id="wr-location-extra" style="display:none;">
                        <div><div class="write-label">Tên địa điểm *</div><input id="wr-loc-name" class="write-input" placeholder="Tên quán, địa điểm…" /></div>
                        <div style="margin-top:10px;"><div class="write-label">Địa chỉ</div><input id="wr-loc-addr" class="write-input" placeholder="Số nhà, đường, quận, thành phố…" /></div>
                    </div>
                    <div>
                        <div class="write-label">Ảnh <span style="font-size:11px;color:var(--ink4);">(tùy chọn)</span></div>
                        <input type="file" id="wr-image-file" accept="image/*" style="display:none;" onchange="previewWriteImage(this,'wr-preview')" />
                        <div onclick="document.getElementById('wr-image-file').click()"
                             style="border:2px dashed #d4b8a0;border-radius:12px;padding:24px;text-align:center;cursor:pointer;color:#a07850;font-size:13px;background:#fdf6f0;">
                            📸 Nhấn để chọn ảnh từ máy
                        </div>
                        <img id="wr-preview" style="display:none;width:100%;border-radius:10px;margin-top:8px;max-height:260px;object-fit:cover;" />
                    </div>
                    <div id="wr-submit-status" style="display:none;padding:10px 14px;border-radius:10px;font-size:13px;"></div>
                    <div class="write-submit-row">
                        <button class="btn-cancel" onclick="showPage('home')">Huỷ</button>
                        <button class="btn-submit" id="wr-submit-btn" onclick="submitPost()">Đăng bài ✓</button>
                    </div>
                </div>

                <!-- FORM: Review quán -->
                <div class="write-form" id="write-form-review" style="display:none;">
                    <div><div class="write-label">Tên quán *</div><input id="rv-name" class="write-input" placeholder="Tên quán ăn, nhà hàng…" /></div>
                    <div><div class="write-label">Địa chỉ quán *</div><input id="rv-address" class="write-input" placeholder="Số nhà, đường, quận, thành phố…" /></div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                        <div><div class="write-label">Thành phố</div><input id="rv-city" class="write-input" placeholder="TP.HCM, Hà Nội…" /></div>
                        <div><div class="write-label">Khoảng giá</div>
                            <select id="rv-price" class="write-input">
                                <option value="">-- Chọn --</option>
                                <option value="&lt;50k">Dưới 50k</option>
                                <option value="50k-100k">50k – 100k</option>
                                <option value="100k-200k">100k – 200k</option>
                                <option value="200k+">Trên 200k</option>
                            </select>
                        </div>
                    </div>
                    <div class="write-label" style="margin-bottom:6px;">Đánh giá chi tiết</div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <div><div style="font-size:12px;color:var(--ink3);margin-bottom:4px;">Hương vị</div><div class="star-picker" id="sp-taste" data-val="5"><span onclick="setStarGroup('sp-taste',1)">★</span><span onclick="setStarGroup('sp-taste',2)">★</span><span onclick="setStarGroup('sp-taste',3)">★</span><span onclick="setStarGroup('sp-taste',4)">★</span><span onclick="setStarGroup('sp-taste',5)">★</span></div></div>
                        <div><div style="font-size:12px;color:var(--ink3);margin-bottom:4px;">Giá cả</div><div class="star-picker" id="sp-price" data-val="5"><span onclick="setStarGroup('sp-price',1)">★</span><span onclick="setStarGroup('sp-price',2)">★</span><span onclick="setStarGroup('sp-price',3)">★</span><span onclick="setStarGroup('sp-price',4)">★</span><span onclick="setStarGroup('sp-price',5)">★</span></div></div>
                        <div><div style="font-size:12px;color:var(--ink3);margin-bottom:4px;">Không gian</div><div class="star-picker" id="sp-space" data-val="5"><span onclick="setStarGroup('sp-space',1)">★</span><span onclick="setStarGroup('sp-space',2)">★</span><span onclick="setStarGroup('sp-space',3)">★</span><span onclick="setStarGroup('sp-space',4)">★</span><span onclick="setStarGroup('sp-space',5)">★</span></div></div>
                        <div><div style="font-size:12px;color:var(--ink3);margin-bottom:4px;">Phục vụ</div><div class="star-picker" id="sp-service" data-val="5"><span onclick="setStarGroup('sp-service',1)">★</span><span onclick="setStarGroup('sp-service',2)">★</span><span onclick="setStarGroup('sp-service',3)">★</span><span onclick="setStarGroup('sp-service',4)">★</span><span onclick="setStarGroup('sp-service',5)">★</span></div></div>
                    </div>
                    <div><div class="write-label">Nhận xét của bạn</div><textarea id="rv-content" class="write-textarea" placeholder="Chia sẻ trải nghiệm của bạn về quán này…"></textarea></div>
                    <div>
                        <div class="write-label">Ảnh quán <span style="font-size:11px;color:var(--ink4);">(tùy chọn)</span></div>
                        <input type="file" id="rv-image-file" accept="image/*" style="display:none;" onchange="previewWriteImage(this,'rv-preview')" />
                        <div onclick="document.getElementById('rv-image-file').click()"
                             style="border:2px dashed #d4b8a0;border-radius:12px;padding:24px;text-align:center;cursor:pointer;color:#a07850;font-size:13px;background:#fdf6f0;">
                            🏪 Nhấn để chọn ảnh quán
                        </div>
                        <img id="rv-preview" style="display:none;width:100%;border-radius:10px;margin-top:8px;max-height:260px;object-fit:cover;" />
                    </div>
                    <div id="rv-submit-status" style="display:none;padding:10px 14px;border-radius:10px;font-size:13px;"></div>
                    <div class="write-submit-row">
                        <button class="btn-cancel" onclick="showPage('home')">Huỷ</button>
                        <button class="btn-submit" id="rv-submit-btn" onclick="submitReview()">Đăng review ✓</button>
                    </div>
                </div>
            </div>
        </div><!-- đóng #page-write -->

        <!-- ===== RIGHT SIDEBAR ===== -->
        <aside class="right-sidebar">
            <div class="rs-section">
                <div class="search-box">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="7" cy="7" r="5" /><path d="M11 11l3 3" /></svg>
                    <input id="sidebar-search-input" placeholder="Tìm món, quán, địa điểm…"
                           onkeydown="if(event.key==='Enter') doSearch(this.value)"
                           oninput="onSearchInput(this.value)" />
                </div>
                <div class="filter-pills">
                    <span class="pill active" onclick="showPage('map')">Gần tôi</span>
                    <span class="pill">Phở</span><span class="pill">Bún bò</span><span class="pill">Cơm tấm</span><span class="pill">Lẩu</span><span class="pill">Bánh mì</span>
                </div>
            </div>
            <div class="rs-section">
                <div class="rs-title">Bản đồ quán ăn</div>
                <div class="mini-map">
                    <svg style="position:absolute;top:0;left:0;width:100%;height:100%;opacity:.25" viewBox="0 0 260 150" preserveAspectRatio="none">
                        <line x1="0" y1="38" x2="260" y2="38" stroke="#0F6E56" stroke-width="0.7" />
                        <line x1="0" y1="75" x2="260" y2="75" stroke="#0F6E56" stroke-width="0.7" />
                        <line x1="0" y1="113" x2="260" y2="113" stroke="#0F6E56" stroke-width="0.7" />
                        <line x1="65" y1="0" x2="65" y2="150" stroke="#0F6E56" stroke-width="0.7" />
                        <line x1="130" y1="0" x2="130" y2="150" stroke="#0F6E56" stroke-width="0.7" />
                        <line x1="195" y1="0" x2="195" y2="150" stroke="#0F6E56" stroke-width="0.7" />
                    </svg>
                    <svg style="position:absolute;top:0;left:0;width:100%;height:100%" viewBox="0 0 260 150">
                        <circle cx="100" cy="70" r="13" fill="#C85A1E" opacity=".9" />
                        <text x="100" y="75" text-anchor="middle" font-size="11">🍜</text>
                        <circle cx="165" cy="48" r="13" fill="#2D6A4F" opacity=".9" />
                        <text x="165" y="53" text-anchor="middle" font-size="11">🥗</text>
                        <circle cx="65" cy="105" r="13" fill="#457B9D" opacity=".9" />
                        <text x="65" y="110" text-anchor="middle" font-size="11">☕</text>
                        <circle cx="200" cy="98" r="13" fill="#E76F51" opacity=".9" />
                        <text x="200" y="103" text-anchor="middle" font-size="11">🦐</text>
                        <circle cx="130" cy="78" r="9" fill="#4361EE" opacity=".95" />
                        <circle cx="130" cy="78" r="18" fill="#4361EE" opacity=".15" />
                    </svg>
                    <button class="map-expand-btn" onclick="showPage('map')">Mở bản đồ →</button>
                </div>
            </div>
            <div class="rs-section">
                <div class="rs-title">Quán nổi bật gần bạn</div>
                <div class="resto-item"><div class="resto-thumb rt1">🍜</div><div style="flex:1;min-width:0;"><div class="resto-name">Phở Hà Nội 1946</div><div style="font-size:11px;color:#F4A96A;">★★★★★ 4.8</div><div class="resto-meta">Mở cửa · 6:00–22:00</div></div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;"><span class="resto-dist">320m</span><a href="https://maps.google.com" target="_blank" style="font-size:10px;color:var(--blue);text-decoration:none;">Chỉ đường ↗</a></div></div>
                <div class="resto-item"><div class="resto-thumb rt2">🥗</div><div style="flex:1;min-width:0;"><div class="resto-name">Cơm Niêu Sài Gòn</div><div style="font-size:11px;color:#F4A96A;">★★★★☆ 4.6</div><div class="resto-meta">Mở cửa · 10:00–21:30</div></div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;"><span class="resto-dist">550m</span><a href="https://maps.google.com" target="_blank" style="font-size:10px;color:var(--blue);text-decoration:none;">Chỉ đường ↗</a></div></div>
                <div class="resto-item"><div class="resto-thumb rt3">☕</div><div style="flex:1;min-width:0;"><div class="resto-name">The Coffee House</div><div style="font-size:11px;color:#F4A96A;">★★★★☆ 4.5</div><div class="resto-meta">Mở cửa · 7:00–23:00</div></div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;"><span class="resto-dist">780m</span><a href="https://maps.google.com" target="_blank" style="font-size:10px;color:var(--blue);text-decoration:none;">Chỉ đường ↗</a></div></div>
            </div>
            <div class="rs-section">
                <div class="rs-title">Đang thịnh hành</div>
                <div class="tag-item"><span class="tag-hash">#</span><div><div class="tag-name">#bunboHue</div><div class="tag-count">4.2k bài đăng hôm nay</div></div></div>
                <div class="tag-item"><span class="tag-hash">#</span><div><div class="tag-name">#amthucDaNang</div><div class="tag-count">2.8k bài đăng hôm nay</div></div></div>
                <div class="tag-item"><span class="tag-hash">#</span><div><div class="tag-name">#congthucnhanh</div><div class="tag-count">1.5k bài đăng hôm nay</div></div></div>
                <div class="tag-item"><span class="tag-hash">#</span><div><div class="tag-name">#reviewSaiGon</div><div class="tag-count">980 bài đăng hôm nay</div></div></div>
                <div class="tag-item"><span class="tag-hash">#</span><div><div class="tag-name">#monanmienTrung</div><div class="tag-count">710 bài đăng hôm nay</div></div></div>
            </div>
        </aside>

    </div>

    <!-- ===== POST DETAIL MODAL ===== -->
    <div class="modal-overlay" id="modal" onclick="closeModal(event)">
        <div class="modal" onclick="e=>e.stopPropagation()">
            <div class="modal-close" onclick="closeModal()">✕</div>
            <div class="modal-content" id="modal-body">
            </div>
            <div class="comment-box">
                <div class="compose-avatar" style="width:32px;height:32px;font-size:12px;">NT</div>
                <textarea class="comment-input" rows="1" placeholder="Thêm bình luận…"></textarea>
                <button class="comment-send">Gửi</button>
            </div>
        </div>
    </div>

    <script>
        

        function showPage(id) {
            // Trang write là overlay — xử lý riêng
            if (id === 'write') {
                if (!Auth.isLoggedIn()) { openAuthModal('login'); return; }
                document.getElementById('page-write').style.display = 'block';
                document.body.style.overflow = 'hidden';
                // Reset về loại đầu tiên
                selectType(document.querySelector('.write-type-btn'), 'recipe');
                return;
            }

            // Đóng write nếu đang mở
            const writeEl = document.getElementById('page-write');
            if (writeEl) { writeEl.style.display = 'none'; document.body.style.overflow = ''; }

            // Ẩn tất cả page, hiện page đúng
            document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
            const target = document.getElementById('page-' + id);
            if (target) target.classList.add('active');

            // Highlight nav
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            const navEl = document.getElementById('nav-' + id);
            if (navEl) navEl.classList.add('active');
            // Load admin khi vào trang admin
            const adminPanel = document.getElementById('admin-nav-panel');
            const mainNav = document.querySelector('.nav');
            if (id === 'admin') {
                if (adminPanel) adminPanel.style.display = 'block';
                setTimeout(() => { if (typeof adminSwitchTab === 'function') adminSwitchTab('stats'); }, 80);
            } else {
                if (adminPanel) adminPanel.style.display = 'none';
            }
            // Load data khi vào trang
            if (id === 'home') loadFeed(_currentFeedType);
            if (id === 'profile' && Auth.isLoggedIn()) {
                fetchAndRenderProfile();
                loadProfilePosts('all');
            }
            if (id === 'saved' && Auth.isLoggedIn()) loadSavedPosts();
        }


        function closeModal(e) {
            if (!e || e.target === document.getElementById('modal')) {
                document.getElementById('modal').classList.remove('open');
                document.body.style.overflow = '';
            }
        }

        function selectType(el, type) {
            document.querySelectorAll('.write-type-btn').forEach(b => b.classList.remove('active'));
            el.classList.add('active');
            document.getElementById('write-form-recipe').style.display = 'none';
            document.getElementById('write-form-review').style.display = 'none';
            if (type === 'recipe' || type === 'photo' || type === 'location') {
                document.getElementById('write-form-recipe').style.display = 'flex';
            } else if (type === 'review') {
                document.getElementById('write-form-review').style.display = 'flex';
            }
        }

        function setStar(n) {
            const stars = document.querySelectorAll('#star-picker span');
            stars.forEach((s, i) => { s.textContent = i < n ? '★' : '☆'; s.style.color = i < n ? '#F4A96A' : ''; });
        }

        // Feed tab switching
        // ═══════════════════════════════════════════════════════════
        //  FEED ENGINE – kết nối API thực, xóa data giả
        // ═══════════════════════════════════════════════════════════

        let _currentFeedType = 'foryou';

        // Helper: avatar initials hoặc ảnh thật
        function renderAvatarHtml(author, size = 40, fontSize = 14) {
            if (author.avatarUrl) {
                return `<img src="${author.avatarUrl}" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;flex-shrink:0;" onerror="this.outerHTML='<div class=\\'post-avatar av1\\' style=\\'width:${size}px;height:${size}px;font-size:${fontSize}px;\\'>${initials(author.name)}</div>'" />`;
            }
            const colors = ['av1', 'av2', 'av3', 'av4', 'av5', 'av6'];
            const idx = (author.userId || 0) % colors.length;
            return `<div class="post-avatar ${colors[idx]}" style="width:${size}px;height:${size}px;font-size:${fontSize}px;">${initials(author.name)}</div>`;
        }

        // Helper: badge loại bài
        function badgeHtml(type) {
            const map = {
                recipe: ['badge-recipe', '🍳 Công thức'],
                review: ['badge-review', '⭐ Review quán'],
                photo: ['badge-recipe', '📸 Ảnh'],
                video: ['badge-video', '🎥 Video'],
                location: ['badge-location', '📍 Địa điểm'],
            };
            const [cls, label] = map[type] || ['badge-recipe', type];
            return `<span class="post-badge ${cls}">${label}</span>`;
        }

        // Helper: thời gian tương đối
        function timeAgo(isoStr) {
            if (!isoStr) return '';
            const diff = Date.now() - new Date(isoStr).getTime();
            const m = Math.floor(diff / 60000);
            if (m < 1) return 'vừa xong';
            if (m < 60) return m + ' phút trước';
            const h = Math.floor(m / 60);
            if (h < 24) return h + ' giờ trước';
            const d = Math.floor(h / 24);
            if (d < 7) return d + ' ngày trước';
            return new Date(isoStr).toLocaleDateString('vi-VN');
        }

        // Render 1 bài viết thành HTML card
        function renderPostCard(post) {
            const author = post.author || {};
            const isLiked = post.isLiked;
            const isSaved = post.isSaved;

            // --- Ảnh ---
            let imagesHtml = '';
            if (post.images && post.images.length > 0) {
                const cls = post.images.length === 1 ? 'single' : post.images.length === 2 ? 'double' : 'triple';
                const imgs = post.images.map(img =>
                    img.url
                        ? `<div class="post-img" style="background:#1a1a1a;"><img src="${img.url}" style="width:100%;max-height:500px;object-fit:contain;display:block;" /></div>`
                        : `<div class="post-img img-warm" style="font-size:56px;">🍽️</div>`
                ).join('');
                imagesHtml = `<div class="post-images ${cls}">${imgs}</div>`;
            }

            // --- Recipe steps ---
            let recipeHtml = '';
            if (post.type === 'recipe' && post.recipe && post.recipe.steps && post.recipe.steps.length > 0) {
                const steps = post.recipe.steps.slice(0, 3).map((s, i) =>
                    `<div class="step"><div class="step-n">${i + 1}</div><div class="step-t">${s}</div></div>`
                ).join('');
                recipeHtml = `<div class="recipe-steps"><div class="recipe-steps-title">Các bước nấu</div>${steps}</div>`;
            }

            // --- Location pill ---
            let locationHtml = '';
            if (post.location && post.location.name) {
                const mapsUrl = `https://maps.google.com/?q=${encodeURIComponent(post.location.name + ' ' + (post.location.address || ''))}`;
                locationHtml = `
            <a class="location-pill" href="${mapsUrl}" target="_blank" onclick="event.stopPropagation()">
                <div class="location-icon"><svg viewBox="0 0 16 16" fill="#C85A1E"><path d="M8 1a5.5 5.5 0 00-5.5 5.5c0 4 5.5 8.5 5.5 8.5S13.5 10.5 13.5 6.5A5.5 5.5 0 008 1zm0 7.5a2 2 0 110-4 2 2 0 010 4z"/></svg></div>
                <div><div class="location-name">${post.location.name}</div><div class="location-addr">${post.location.address || ''}</div></div>
                <span class="location-map-badge">Chỉ đường ↗</span>
            </a>`;
            }

            const likedFill = isLiked ? 'currentColor' : 'none';
            const savedFill = isSaved ? 'currentColor' : 'none';
            const currentUser = Auth.getUser();
            const currentUserId = currentUser && (currentUser.userId || currentUser.UserId || 0);
            const isOwn = currentUserId > 0 && currentUserId === author.userId;

            return `
    <article class="post" onclick="openPostModal(${post.id})">
        <div class="post-header">
            ${renderAvatarHtml(author)}
            <div class="post-meta">
                <div class="post-top">
                    <span class="post-name">${author.name || 'Người dùng'}</span>
                    <span class="post-handle">@${author.username || ''}</span>
                    <span class="post-time">· ${timeAgo(post.createdAt)}</span>
                    ${badgeHtml(post.type)}
                    ${!isOwn
                    ? `<button class="follow-btn ${post._isFollowing ? 'following' : ''}" data-uid="${author.userId}" onclick="followAction(this,event)">${post._isFollowing ? '✓ Đang theo dõi' : '+ Theo dõi'}</button>`
                    : `<button class="post-menu-btn" onclick="togglePostMenu(event,'${post.id}','${(post.type || '').replace(/'/g, '')}')" title="Tuỳ chọn">⋯</button>`
                    }
                </div>
            </div>
        </div>
        ${post.title ? `<p class="post-text"><strong>${post.title}</strong>${post.content ? ' — ' + post.content : ''}</p>` : `<p class="post-text">${post.content || ''}</p>`}
        ${imagesHtml}
        ${recipeHtml}
        ${locationHtml}
        <div class="post-actions">
            <button class="action ${isLiked ? 'liked' : ''}" data-pid="${post.id}" data-count="${post.likesCount || 0}" onclick="likeAction(this,event)">
                <svg viewBox="0 0 20 20" fill="${likedFill}" stroke="currentColor" stroke-width="1.5"><path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z"/></svg>
               <span class="like-count">${fmtNum(post.likesCount)}</span>
            </button>
            <button class="action" onclick="event.stopPropagation();openPostModal(${post.id})">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7z"/></svg>
                ${fmtNum(post.commentsCount)}
            </button>
            <button class="action ${post.isReposted ? 'reposted' : ''}" 
                    data-pid="${post.id}" onclick="repostAction(this,event)"
                    title="${post.isReposted ? 'Bỏ đăng lại' : 'Đăng lại bài này'}">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M4 4l4-4 4 4M8 0v13M16 16l-4 4-4-4M12 20V7"/>
                </svg>
                ${post.isReposted ? 'Đã đăng lại' : 'Đăng lại'}
            </button>
            <div class="action-spacer"></div>
            <button class="action ${isSaved ? 'saved' : ''}" data-pid="${post.id}" onclick="saveAction(this,event)">
                <svg viewBox="0 0 20 20" fill="${savedFill}" stroke="${isSaved ? 'none' : 'currentColor'}" stroke-width="1.5"><path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-3-5 3V4z"/></svg>
                Lưu
            </button>
        </div>
    </article>`;
        }

        // Load feed từ API
        async function loadFeed(type = 'foryou') {
            _currentFeedType = type;
            const container = document.getElementById('feed-container');
            container.innerHTML = `<div id="feed-loading" style="padding:40px;text-align:center;color:var(--ink3);font-size:14px;">Đang tải bài viết…</div>`;

            // Tab "Đang theo dõi" yêu cầu đăng nhập
            if (type === 'following' && !Auth.isLoggedIn()) {
                container.innerHTML = `
            <div style="padding:60px 26px;text-align:center;">
                <div style="font-size:40px;margin-bottom:12px;">🔒</div>
                <div style="font-size:16px;font-weight:500;color:var(--ink);margin-bottom:6px;">Đăng nhập để xem bài từ người theo dõi</div>
                <button onclick="openAuthModal('login')" style="margin-top:14px;padding:10px 24px;background:var(--orange);color:white;border:none;border-radius:20px;font-family:var(--sans);font-size:14px;cursor:pointer;">Đăng nhập</button>
            </div>`;
                return;
            }

            try {
                const headers = Auth.isLoggedIn() ? Auth.authHeaders() : { 'Content-Type': 'application/json' };
                const res = await fetch(`${API_BASE}/api/posts/feed?type=${type}&limit=20`, { headers });
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const json = await res.json();
                const posts = json.data || [];

                if (posts.length === 0) {
                    container.innerHTML = `
                <div style="padding:80px 26px;text-align:center;">
                    <div style="font-size:48px;margin-bottom:14px;">🍽️</div>
                    <div style="font-family:var(--serif);font-size:20px;color:var(--ink);margin-bottom:8px;">Chưa có bài viết nào</div>
                    <div style="font-size:14px;color:var(--ink3);margin-bottom:20px;">Hãy là người đầu tiên chia sẻ!</div>
                    <button onclick="requireLogin('write')" style="padding:10px 24px;background:var(--orange);color:white;border:none;border-radius:20px;font-family:var(--sans);font-size:14px;cursor:pointer;">✏️ Đăng bài đầu tiên</button>
                </div>`;
                    return;
                }

                container.innerHTML = posts.map(renderPostCard).join('');

            } catch (err) {
                console.error('Feed error:', err);
                container.innerHTML = `
            <div style="padding:60px 26px;text-align:center;">
                <div style="font-size:36px;margin-bottom:12px;">⚠️</div>
                <div style="font-size:14px;color:var(--ink3);">Không thể tải bài viết. Kiểm tra kết nối API.<br><small style="opacity:.7;">${err.message}</small></div>
                <button onclick="loadFeed('${type}')" style="margin-top:14px;padding:8px 20px;background:var(--orange);color:white;border:none;border-radius:20px;font-family:var(--sans);font-size:13px;cursor:pointer;">Thử lại</button>
            </div>`;
            }
        }

        // Mở modal bài viết – gọi API thực theo postId (số)
        async function openPostModal(postId) {
            const modal = document.getElementById('modal');
            const body = document.getElementById('modal-body');
            body.innerHTML = `<div style="padding:40px;text-align:center;color:var(--ink3);">Đang tải…</div>`;
            modal.classList.add('open');
            document.body.style.overflow = 'hidden';

            try {
                const headers = Auth.isLoggedIn() ? Auth.authHeaders() : { 'Content-Type': 'application/json' };
                const res = await fetch(`${API_BASE}/api/posts/${postId}`, { headers });
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const json = await res.json();
                const post = json.data;
                const author = post.author || {};

                // Comments
                let commentsHtml = '<div style="color:var(--ink3);font-size:13px;">Đang tải bình luận…</div>';

                body.innerHTML = `
            <div style="padding:8px 0 0;">
                <div class="post-header">
                    ${renderAvatarHtml(author)}
                    <div class="post-meta">
                        <div class="post-top">
                            <span class="post-name">${author.name || ''}</span>
                            <span class="post-handle">@${author.username || ''}</span>
                            <span class="post-time">· ${timeAgo(post.createdAt)}</span>
                            ${badgeHtml(post.type)}
                        </div>
                    </div>
                </div>
                ${post.title ? `<p class="post-text" style="font-size:17px;"><strong>${post.title}</strong></p>` : ''}
                ${post.content ? `<p class="post-text">${post.content}</p>` : ''}
                ${(post.images && post.images.length > 0) ? `
                    <div style="margin:10px 0;border-radius:14px;overflow:hidden;">
                        ${post.images.map(img => img.url
                            ? `<img src="${img.url}" style="width:100%;max-height:420px;object-fit:cover;display:block;" />`
                            : '').join('')}
                    </div>` : ''}
                ${post.type === 'recipe' && post.recipe ? renderRecipeInModal(post.recipe) : ''}
                ${post.location ? `<a class="location-pill" href="https://maps.google.com/?q=${encodeURIComponent(post.location.name)}" target="_blank"><div class="location-icon">📍</div><div><div class="location-name">${post.location.name}</div><div class="location-addr">${post.location.address || ''}</div></div><span class="location-map-badge">Chỉ đường ↗</span></a>` : ''}
                <div id="modal-comments-section" style="border-top:1px solid var(--border);padding-top:14px;margin-top:4px;">
                    <div style="font-family:var(--serif);font-size:14px;font-weight:500;color:var(--ink);margin-bottom:10px;">Bình luận (${fmtNum(post.commentsCount)})</div>
                    <div id="modal-comments-list">${commentsHtml}</div>
                </div>
            </div>`;

                // Load comments async
                loadModalComments(postId);

            } catch (err) {
                body.innerHTML = `<div style="padding:30px;text-align:center;color:var(--ink3);">Không thể tải bài viết.<br><small>${err.message}</small></div>`;
            }
        }

        function renderRecipeInModal(recipe) {
            if (!recipe) return '';
            let html = '<div class="recipe-steps" style="margin-top:12px;">';
            html += '<div class="recipe-steps-title">📋 Nguyên liệu</div>';
            if (recipe.ingredients && recipe.ingredients.length) {
                html += recipe.ingredients.map(i => `<div class="step"><div class="step-n">·</div><div class="step-t">${i}</div></div>`).join('');
            }
            html += '<div class="recipe-steps-title" style="margin-top:10px;">👨‍🍳 Các bước nấu</div>';
            if (recipe.steps && recipe.steps.length) {
                html += recipe.steps.map((s, i) => `<div class="step"><div class="step-n">${i + 1}</div><div class="step-t">${s}</div></div>`).join('');
            }
            html += '</div>';
            return html;
        }

        async function loadModalComments(postId) {
            const listEl = document.getElementById('modal-comments-list');
            if (!listEl) return;
            try {
                const res = await fetch(`${API_BASE}/api/posts/${postId}/comments`);
                const json = await res.json();
                const comments = json.data || [];
                if (comments.length === 0) {
                    listEl.innerHTML = `<div style="color:var(--ink3);font-size:13px;padding:8px 0;">Chưa có bình luận. Hãy là người đầu tiên!</div>`;
                } else {
                    listEl.innerHTML = comments.map(c => `
                <div class="comment-item">
                    ${renderAvatarHtml(c.author || { name: c.fullName, username: c.username, userId: c.userId }, 32, 12)}
                    <div>
                        <div style="font-size:13px;font-weight:500;color:var(--ink);">${c.fullName || c.username || 'Người dùng'}</div>
                        <div class="comment-text">${c.content || ''}</div>
                        <div class="comment-time">${timeAgo(c.createdAt)}</div>
                    </div>
                </div>`).join('');
                }

                // Thêm ô nhập comment nếu đã đăng nhập
                if (Auth.isLoggedIn()) {
                    const section = document.getElementById('modal-comments-section');
                    if (section && !document.getElementById('modal-comment-input')) {
                        section.insertAdjacentHTML('beforeend', `
                    <div class="comment-box" style="padding:12px 0 0;">
                        <div class="user-avatar-dyn" style="width:32px;height:32px;font-size:12px;">${initials((Auth.getUser() || {}).FullName || '')}</div>
                        <textarea id="modal-comment-input" class="comment-input" placeholder="Viết bình luận…" rows="2"></textarea>
                        <button class="comment-send" onclick="submitComment(${postId})">Gửi</button>
                    </div>`);
                    }
                }
            } catch { /* ignore */ }
        }

        async function submitComment(postId) {
            const input = document.getElementById('modal-comment-input');
            if (!input || !input.value.trim()) return;
            const content = input.value.trim();
            input.value = '';
            try {
                await fetch(`${API_BASE}/api/posts/${postId}/comments`, {
                    method: 'POST',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({ content })
                });
                loadModalComments(postId);
            } catch { /* ignore */ }
        }

        // Feed tabs click
        document.querySelectorAll('.feed-tab').forEach(tab => {
            tab.addEventListener('click', function () {
                document.querySelectorAll('.feed-tab').forEach(t => t.classList.remove('active'));
                this.classList.add('active');
                loadFeed(this.dataset.type || 'foryou');
            });
        });

      

        // ── UPLOAD ẢNH TỪ MÁY ────────────────────────────────────────
        function previewWriteImage(input, previewId) {
            const file = input.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                const img = document.getElementById(previewId);
                img.src = e.target.result;
                img.style.display = 'block';
                // Cập nhật text vùng chọn
                const dropZone = input.nextElementSibling;
                if (dropZone) dropZone.textContent = '✅ ' + file.name;
            };
            reader.readAsDataURL(file);
        }

        function readFileAsBase64(input) {
            const file = input?.files?.[0];
            if (!file) return Promise.resolve(null);
            return new Promise(resolve => {
                const r = new FileReader();
                r.onload = e => resolve({ base64: e.target.result.split(',')[1], type: file.type, name: file.name });
                r.readAsDataURL(file);
            });
        }

        // Override submitPost để dùng file upload
        const _origSubmitPost = submitPost;
        submitPost = async function () {
            if (!Auth.isLoggedIn()) { openAuthModal('login'); return; }

            const title = (document.getElementById('wr-title')?.value || '').trim();
            const content = (document.getElementById('wr-content')?.value || '').trim();

            if (!title && !content) {
                showStatus('wr-submit-status', '⚠️ Vui lòng nhập tiêu đề hoặc nội dung.', false); return;
            }
            if (_writeType === 'location' && !document.getElementById('wr-loc-name')?.value.trim()) {
                showStatus('wr-submit-status', '⚠️ Vui lòng nhập tên địa điểm.', false); return;
            }

            let recipeData = null;
            if (_writeType === 'recipe') {
                const ingredients = (document.getElementById('wr-ingredients')?.value || '').split('\n').map(s => s.trim()).filter(Boolean);
                const steps = (document.getElementById('wr-steps')?.value || '').split('\n').map(s => s.trim()).filter(Boolean);
                recipeData = JSON.stringify({
                    cookTime: document.getElementById('wr-cook-time')?.value.trim() || '',
                    servings: document.getElementById('wr-servings')?.value.trim() || '',
                    difficulty: document.getElementById('wr-difficulty')?.value || 'Dễ',
                    ingredients, steps
                });
            }

            const payload = {
                postType: _writeType,
                title: title || null,
                content: content || null,
                recipeData: recipeData,
                locationName: _writeType === 'location' ? (document.getElementById('wr-loc-name')?.value.trim() || null) : null,
                locationAddress: _writeType === 'location' ? (document.getElementById('wr-loc-addr')?.value.trim() || null) : null,
            };

            const btn = document.getElementById('wr-submit-btn');
            btn.disabled = true; btn.textContent = 'Đang đăng…';

            try {
                const res = await fetch(`${API_BASE}/api/posts`, {
                    method: 'POST', headers: Auth.authHeaders(), body: JSON.stringify(payload)
                });
                const json = await res.json();
                if (!res.ok) { showStatus('wr-submit-status', '❌ ' + (json.message || json.error || 'Đăng thất bại.'), false); return; }

                // Upload ảnh nếu có
                const imageFile = await readFileAsBase64(document.getElementById('wr-image-file'));
                if (imageFile && json.data?.id) {
                    await fetch(`${API_BASE}/api/posts/${json.data.id}/images/upload`, {
                        method: 'POST', headers: Auth.authHeaders(),
                        body: JSON.stringify({ base64: imageFile.base64, mimeType: imageFile.type, fileName: imageFile.name, displayOrder: 0 })
                    }).catch(() => { });
                }

                showStatus('wr-submit-status', '✅ Đăng bài thành công!', true);
                // Reset form
                ['wr-title', 'wr-content', 'wr-ingredients', 'wr-steps', 'wr-cook-time', 'wr-servings', 'wr-loc-name', 'wr-loc-addr'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
                const fi = document.getElementById('wr-image-file'); if (fi) fi.value = '';
                const pr = document.getElementById('wr-preview'); if (pr) { pr.src = ''; pr.style.display = 'none'; }

                setTimeout(() => { showPage('home'); loadFeed('foryou'); }, 1200);
            } catch (err) {
                showStatus('wr-submit-status', '❌ Lỗi: ' + err.message, false);
            } finally {
                btn.disabled = false; btn.textContent = 'Đăng bài ✓';
            }
        };

        // Filter pills
        document.querySelectorAll('.filter-pills .pill, .recipe-filters .pill, .review-filters-bar .pill, .saved-tabs .saved-tab, .profile-tabs .profile-tab').forEach(pill => {
            pill.addEventListener('click', function () {
                const parent = this.closest('.filter-pills, .recipe-filters, .review-filters-bar, .saved-tabs, .profile-tabs');
                parent.querySelectorAll('.pill, .saved-tab, .profile-tab').forEach(p => p.classList.remove('active'));
                this.classList.add('active');
            });
        });

        // Map filter buttons
        document.querySelectorAll('.map-filter-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                document.querySelectorAll('.map-filter-btn').forEach(b => b.classList.remove('active'));
                this.classList.add('active');
            });
        });

        // Map list items
        document.querySelectorAll('.map-resto-card').forEach(card => {
            card.addEventListener('click', function () {
                document.querySelectorAll('.map-resto-card').forEach(c => c.classList.remove('active'));
                this.classList.add('active');
            });
        });

        // ═══════════════════════════════════════════════════════════
        //  AUTH MODULE
        //  ⚠️  Đổi port 44361 thành port thực của project API bạn
        // ═══════════════════════════════════════════════════════════
        const API_BASE = 'https://localhost:44361';

        let _pendingPage = null;

        const Auth = {
            save(token, user) {
                localStorage.setItem('ft_jwt', token);
                localStorage.setItem('ft_user', JSON.stringify(user));
            },
            getToken() { return localStorage.getItem('ft_jwt') || localStorage.getItem('ft_token'); },
            isLoggedIn() { return !!(localStorage.getItem('ft_jwt') || localStorage.getItem('ft_token')); }, 
            getUser() { try { return JSON.parse(localStorage.getItem('ft_user')); } catch { return null; } },
            getProfile() { try { return JSON.parse(localStorage.getItem('ft_profile')); } catch { return null; } },
            saveProfile(p) { localStorage.setItem('ft_profile', JSON.stringify(p)); },
            authHeaders() {
                return {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + this.getToken()
                };
            },
            clear() {
                localStorage.removeItem('ft_jwt');
                localStorage.removeItem('ft_user');
                localStorage.removeItem('ft_profile');
                localStorage.removeItem('ft_role');
            }
        };

        function initials(str) {
            if (!str) return '?';
            return str.trim().split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2);
        }

        // ── Định dạng số: 1200 → 1.2k ────────────────────────────────
        function fmtNum(n) {
            if (n === undefined || n === null) return '0';
            if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.0', '') + 'M';
            if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '') + 'k';
            return String(n);
        }

        // ── Định dạng ngày tham gia ───────────────────────────────────
        function fmtJoinDate(iso) {
            if (!iso) return '';
            const d = new Date(iso);
            const months = ['tháng 1', 'tháng 2', 'tháng 3', 'tháng 4', 'tháng 5', 'tháng 6',
                'tháng 7', 'tháng 8', 'tháng 9', 'tháng 10', 'tháng 11', 'tháng 12'];
            return 'Tham gia ' + months[d.getMonth()] + '/' + d.getFullYear();
        }

        // ── Render profile page với data ──────────────────────────────
        function renderProfile(p) {
            // Ưu tiên override cục bộ (chỉnh sửa offline)
            const nameOverride = localStorage.getItem('ft_name_override');
            const bioOverride = localStorage.getItem('ft_bio_override');
            const displayName = nameOverride || p.FullName || p.fullName || p.Username || p.username || '—';
            const bio = bioOverride || p.Bio || p.bio || '';

            const bigAv = document.getElementById('profile-big-avatar');
            if (p.AvatarUrl) {
                bigAv.style.backgroundImage = `url(${p.AvatarUrl})`;
                bigAv.style.backgroundSize = 'cover';
                bigAv.textContent = '';
            } else {
                bigAv.style.backgroundImage = '';
                bigAv.textContent = initials(displayName);
            }

            document.getElementById('profile-name').textContent = displayName;
            document.getElementById('profile-handle').textContent =
                '@' + (p.Username || p.username || '—') + ' · ' + fmtJoinDate(p.CreatedAt || p.createdAt);

            const bioEl = document.getElementById('profile-bio');
            if (bio) {
                bioEl.textContent = bio;
                bioEl.style.fontStyle = 'normal';
                bioEl.style.color = 'var(--ink2)';
            } else {
                bioEl.textContent = 'Chưa có giới thiệu.';
                bioEl.style.fontStyle = 'italic';
                bioEl.style.color = 'var(--ink3)';
            }

            document.getElementById('stat-posts').textContent = fmtNum(p.PostsCount || p.postsCount || 0);
            document.getElementById('stat-followers').textContent = fmtNum(p.FollowersCount || p.followersCount || 0);
            document.getElementById('stat-following').textContent = fmtNum(p.FollowingCount || p.followingCount || 0);
        }

        // ── Lấy profile đầy đủ từ API ─────────────────────────────────
        async function fetchAndRenderProfile() {
            if (!Auth.isLoggedIn()) return;
            try {
                const res = await fetch(API_BASE + '/api/users/profile', {
                    headers: Auth.authHeaders()
                });
                if (res.ok) {
                    const p = await res.json();
                    Auth.saveProfile(p);
                    renderProfile(p);
                }
            } catch (e) {
                // Nếu mất mạng, vẫn render từ cache
                const cached = Auth.getProfile();
                if (cached) renderProfile(cached);
                else {
                    const u = Auth.getUser();
                    if (u) renderProfile({
                        Username: u.Username || u.username,
                        FullName: u.FullName || u.fullName
                    });
                }
            }
        }

        // ── Render lưới bài đăng profile ──────────────────────────────
        const POST_EMOJI_MAP = { recipe: '📋', review: '⭐', photo: '📸', video: '🎥', location: '📍' };
        const POST_IMG_CLASS = ['img-warm', 'img-red', 'img-green', 'img-blue', 'img-purple', 'img-yellow'];

        function renderPostsGrid(posts) {
            const grid = document.getElementById('profile-posts-grid');
            if (!posts || posts.length === 0) {
                grid.innerHTML = `<div style="grid-column:1/-1;padding:40px;text-align:center;color:var(--ink3);font-size:14px;">
                    <div style="font-size:40px;margin-bottom:12px;">🍽️</div>
                    Chưa có bài đăng nào. Hãy chia sẻ điều gì đó!
                </div>`;
                return;
            }
            grid.innerHTML = posts.map((p, i) => {
                const imgCls = POST_IMG_CLASS[i % POST_IMG_CLASS.length];
                const postType = p.type || p.PostType || 'photo';
                const emoji = POST_EMOJI_MAP[postType] || '🍴';
                const firstImg = p.images && p.images.length > 0 ? p.images[0].url : null;
                const postId = p.id || p.PostId || 0;
                const thumb = firstImg
                    ? `<img src="${firstImg}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`
                    : `<span style="font-size:28px;">${emoji}</span>`;
                return `<div class="profile-post-thumb ${firstImg ? '' : imgCls}" 
                             style="cursor:pointer;display:flex;align-items:center;justify-content:center;overflow:hidden;"
                             onclick="openPostModal(${postId})">${thumb}</div>`;
            }).join('');
        }

        let _currentPostFilter = 'all';
        async function loadProfilePosts(filter) {
            _currentPostFilter = filter || 'all';
            // Cập nhật tab active
            document.querySelectorAll('.profile-tab').forEach((t, i) => {
                const maps = ['all', 'recipe', 'review', 'location'];
                t.classList.toggle('active', maps[i] === _currentPostFilter);
            });

            const grid = document.getElementById('profile-posts-grid');
            const u = Auth.getUser();
            if (!u) return;
            grid.innerHTML = `<div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--ink3);">Đang tải…</div>`;

            try {
                const userId = u.userId || u.UserId;
                const res = await fetch(API_BASE + '/api/posts/user/' + userId, {
                    headers: Auth.authHeaders()
                });
                if (res.ok) {
                    const json = await res.json();
                    let posts = json.data || json;
                    if (filter && filter !== 'all') {
                        posts = posts.filter(p => (p.type || p.PostType) === filter);
                    }
                    renderPostsGrid(posts);
                } else {
                    grid.innerHTML = `<div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--ink3);">Không thể tải bài viết.</div>`;
                }
            } catch {
                grid.innerHTML = `<div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--ink3);">Lỗi kết nối. Kiểm tra server.</div>`;
            }
        }

        async function openPostById(id) {
            if (!id) return;
            try {
                const res = await fetch(API_BASE + '/api/posts/' + id, {
                    headers: { 'Authorization': 'Bearer ' + Auth.getToken() }
                });
                if (res.ok) {
                    const json = await res.json();
                    const p = json.data || json;
                    // Hiển thị trong modal với dữ liệu thực
                    const body = document.getElementById('modal-body');
                    body.innerHTML = renderPostDetail(p);
                    document.getElementById('modal').classList.add('open');
                    document.body.style.overflow = 'hidden';
                }
            } catch { openModal('post1'); } // fallback demo
        }

        function renderPostDetail(p) {
            return `<div style="padding:8px 0 0;">
              <div class="post-header">
                <div class="post-avatar" style="background:linear-gradient(135deg,#F4A96A,#C85A1E);">${initials(p.FullName || p.Username || '')}</div>
                <div class="post-meta">
                  <div class="post-top">
                    <span class="post-name">${p.FullName || p.Username || ''}</span>
                    <span class="post-handle">@${p.Username || ''}</span>
                    <span class="post-badge badge-recipe">${p.PostType || 'bài viết'}</span>
                  </div>
                </div>
              </div>
              <p class="post-text">${p.Content || p.Title || ''}</p>
              <div style="border-top:1px solid var(--border);padding-top:14px;">
                <div style="font-size:13px;color:var(--ink3);">❤️ ${p.LikesCount || 0} · 💬 ${p.CommentsCount || 0}</div>
              </div>
            </div>`;
        }

        // ── applyAuthState: cập nhật UI theo trạng thái đăng nhập ──
        function applyAuthState() {
            const loggedIn = Auth.isLoggedIn();
            document.getElementById('sidebar-guest').style.display = loggedIn ? 'none' : 'flex';
            document.getElementById('sidebar-user').style.display = loggedIn ? 'flex' : 'none';
            const composeBox = document.getElementById('compose-box');
            if (composeBox) composeBox.style.display = loggedIn ? 'flex' : 'none';

            if (loggedIn) {
                const u = Auth.getUser();
                const nameOverride = localStorage.getItem('ft_name_override');
                // auth.js lưu camelCase: fullName, username
                // Default.aspx lưu PascalCase: FullName, Username — hỗ trợ cả hai
                const displayName = nameOverride || u.FullName || u.fullName || u.Username || u.username || '';
                const handle = u.Username || u.username || '';
                document.getElementById('sidebar-avatar').textContent = initials(displayName);
                document.getElementById('sidebar-name').textContent = displayName;
                document.getElementById('sidebar-handle').textContent = '@' + handle;
                const ci = document.getElementById('compose-avatar-initials');
                if (ci) ci.textContent = initials(displayName);
                // Nếu đang ở trang profile, render luôn
                if (document.getElementById('page-profile').classList.contains('active')) {
                    fetchAndRenderProfile();
                }
            }
              // Hiển thị menu Admin nếu là admin
              const adminWrap = document.getElementById('nav-admin-wrap');
            if (adminWrap) {
                      const role = localStorage.getItem('ft_role');
                       adminWrap.style.display = (loggedIn && role === 'admin') ? 'block' : 'none';
                   }
        }

        // ── Mở auth modal ──────────────────────────────────────────────
        function openAuthModal(tab) {
            switchAuthTab(tab || 'login');
            clearMsgs();
            document.getElementById('auth-modal').classList.add('open');
            document.body.style.overflow = 'hidden';
        }

        function closeAuthModal() {
            document.getElementById('auth-modal').classList.remove('open');
            document.body.style.overflow = '';
            _pendingPage = null;
        }

        function handleModalBgClick(e) {
            if (e.target === document.getElementById('auth-modal')) closeAuthModal();
        }

        function requireLogin(pageId) {
            if (Auth.isLoggedIn()) {
                showPage(pageId);
            } else {
                _pendingPage = pageId;
                openAuthModal('login');
            }
        }

        function switchAuthTab(tab) {
            ['login', 'register'].forEach(t => {
                document.getElementById('apanel-' + t).classList.toggle('active', t === tab);
                document.getElementById('atab-' + t).classList.toggle('active', t === tab);
            });
            clearMsgs();
        }

        function clearMsgs() {
            ['login-msg', 'reg-msg'].forEach(id => {
                const el = document.getElementById(id);
                if (el) { el.className = 'auth-msg'; el.textContent = ''; }
            });
        }

        function showMsg(id, text, type) {
            const el = document.getElementById(id);
            el.className = 'auth-msg ' + type;
            el.textContent = text;
        }

        async function doLogin() {
            clearMsgs();
            const username = document.getElementById('li-username').value.trim();
            const password = document.getElementById('li-password').value;
            if (!username || !password) { showMsg('login-msg', 'Vui lòng nhập đầy đủ thông tin.', 'error'); return; }
            const btn = document.getElementById('li-btn');
            btn.disabled = true; btn.textContent = 'Đang đăng nhập…';
            try {
                const res = await fetch(API_BASE + '/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ Username: username, Password: password })
                });
                const data = await res.json();
                if (res.ok) {
                    Auth.save(data.token || data.Token, data);
                    const role = (data.role || data.Role || data.isAdmin || data.IsAdmin ? 'admin' : 'user');
                    localStorage.setItem('ft_role', role);
                    localStorage.setItem('ft_role', role);
                      closeAuthModal();
                    location.reload();
                 } else {
                    showMsg('login-msg', data.error || data.message || 'Đăng nhập thất bại.', 'error');
                }
            } catch {
                showMsg('login-msg', 'Không kết nối được API. Kiểm tra server đang chạy chưa.', 'error');
            } finally {
                btn.disabled = false; btn.textContent = 'Đăng nhập';
            }
        }

        async function doRegister() {
            clearMsgs();
            const fullname = document.getElementById('re-fullname').value.trim();
            const username = document.getElementById('re-username').value.trim();
            const email = document.getElementById('re-email').value.trim();
            const password = document.getElementById('re-password').value;
            if (!fullname || !username || !email || !password) { showMsg('reg-msg', 'Vui lòng điền đầy đủ tất cả các trường.', 'error'); return; }
            if (password.length < 6) { showMsg('reg-msg', 'Mật khẩu phải có ít nhất 6 ký tự.', 'error'); return; }
            const btn = document.getElementById('re-btn');
            btn.disabled = true; btn.textContent = 'Đang tạo tài khoản…';
            try {
                const res = await fetch(API_BASE + '/api/auth/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ Username: username, Password: password, Email: email, FullName: fullname })
                });
                const data = await res.json();
                if (res.ok || res.status === 201) {
                    Auth.save(data.token || data.Token, data);
                    const name = data.fullName || data.FullName || data.username || data.Username || '';
                    showMsg('reg-msg', `Chào mừng ${name}! 🎉`, 'success');
                    setTimeout(() => {
                        closeAuthModal();
                        location.reload();
                    }, 1000);
                } else {
                    showMsg('reg-msg', data.error || data.message || 'Đăng ký thất bại.', 'error');
                }
            } catch {
                showMsg('reg-msg', 'Không kết nối được API. Kiểm tra server đang chạy chưa.', 'error');
            } finally {
                btn.disabled = false; btn.textContent = 'Tạo tài khoản';
            }
        }

        function doLogout() {
            Auth.clear();
            location.reload();
        }

        document.addEventListener('keydown', e => {
            if (e.key !== 'Enter' || !document.getElementById('auth-modal').classList.contains('open')) return;
            document.getElementById('apanel-login').classList.contains('active') ? doLogin() : doRegister();
        });

        // ═══════════════════════════════════════════════════════════
        //  EDIT PROFILE MODAL
        // ═══════════════════════════════════════════════════════════
        function openEditProfileModal() {
            const u = Auth.getUser();
            const p = Auth.getProfile();
            const nameOverride = localStorage.getItem('ft_name_override');
            const bioOverride = localStorage.getItem('ft_bio_override');
            document.getElementById('edit-fullname').value = nameOverride || (p && (p.FullName || p.fullName)) || (u && (u.FullName || u.fullName)) || '';
            document.getElementById('edit-bio').value = bioOverride || (p && (p.Bio || p.bio)) || '';
            const msgEl = document.getElementById('edit-msg');
            msgEl.className = 'auth-msg'; msgEl.textContent = '';
            document.getElementById('edit-profile-modal').classList.add('open');
            document.body.style.overflow = 'hidden';
        }

        function closeEditProfileModal(e) {
            if (!e || e.target === document.getElementById('edit-profile-modal')) {
                document.getElementById('edit-profile-modal').classList.remove('open');
                document.body.style.overflow = '';
            }
        }

        async function saveEditProfile() {
            const fullname = document.getElementById('edit-fullname').value.trim();
            const bio = document.getElementById('edit-bio').value.trim();
            const location = document.getElementById('edit-location')?.value.trim() || '';
            const msgEl = document.getElementById('edit-msg');

            if (!fullname) {
                msgEl.className = 'auth-msg error';
                msgEl.textContent = 'Tên không được để trống.';
                return;
            }

            try {
                const res = await fetch(API_BASE + '/api/users/profile', {
                    method: 'PUT',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({ fullName: fullname, bio, location })
                });

                if (res.ok) {
                    const profile = await res.json();
                    Auth.saveProfile(profile);
                    // Xóa override cũ
                    localStorage.removeItem('ft_name_override');
                    localStorage.removeItem('ft_bio_override');
                    renderProfile(profile);
                    applyAuthState();
                    msgEl.className = 'auth-msg success';
                    msgEl.textContent = '✅ Đã lưu hồ sơ!';
                    setTimeout(closeEditProfileModal, 900);
                } else {
                    const j = await res.json().catch(() => ({}));
                    msgEl.className = 'auth-msg error';
                    msgEl.textContent = j.error || 'Lưu thất bại.';
                }
            } catch (err) {
                msgEl.className = 'auth-msg error';
                msgEl.textContent = 'Lỗi kết nối: ' + err.message;
            }
        }

        // ═══════════════════════════════════════════════════════════
        //  AUTH REQUIRED POPUP
        // ═══════════════════════════════════════════════════════════
        let _popupTimer = null;
        function showAuthPopup(msg) {
            const popup = document.getElementById('auth-required-popup');
            document.getElementById('popup-msg-text').textContent = msg || 'Bạn cần đăng nhập để tiếp tục';
            popup.classList.add('show');
            clearTimeout(_popupTimer);
            _popupTimer = setTimeout(hideAuthPopup, 4000);
        }
        function hideAuthPopup() {
            document.getElementById('auth-required-popup').classList.remove('show');
        }

        // ═══════════════════════════════════════════════════════════
        //  FOLLOW / LIKE / SAVE — kết nối API thực
        // ═══════════════════════════════════════════════════════════

        // Follow: cần userId của người được follow (gắn vào btn qua data-uid)
        async function followAction(btn, e) {
            e.stopPropagation();
            if (!Auth.isLoggedIn()) {
                showAuthPopup('Đăng nhập để theo dõi người dùng này');
                return;
            }
            const targetId = btn.dataset.uid;
            if (!targetId) {
                // UI-only toggle nếu chưa có targetId
                btn.classList.toggle('following');
                btn.textContent = btn.classList.contains('following') ? '✓ Đang theo dõi' : '+ Theo dõi';
                return;
            }
            btn.disabled = true;
            try {
                const res = await fetch(API_BASE + '/api/users/follow/' + targetId, {
                    method: 'POST', headers: Auth.authHeaders()
                });
                if (res.ok) {
                    const data = await res.json();
                    btn.classList.toggle('following', data.IsFollowing);
                    btn.textContent = data.IsFollowing ? '✓ Đang theo dõi' : '+ Theo dõi';
                }
            } catch {
                btn.classList.toggle('following');
                btn.textContent = btn.classList.contains('following') ? '✓ Đang theo dõi' : '+ Theo dõi';
            } finally { btn.disabled = false; }
        }

        // Like
        async function likeAction(btn, e) {
            e.stopPropagation();
            if (!Auth.isLoggedIn()) {
                showAuthPopup('Đăng nhập để thích bài viết này');
                return;
            }
            const postId = btn.dataset.pid;

            // Toggle optimistic
            btn.classList.toggle('liked');
            const isLiked = btn.classList.contains('liked');
            const svg = btn.querySelector('svg');
            if (svg) {
                svg.setAttribute('fill', isLiked ? 'currentColor' : 'none');
                svg.setAttribute('stroke', isLiked ? 'none' : 'currentColor');
            }

            // Cập nhật count optimistic
            const countSpan = btn.querySelector('.like-count');
            const rawCount = parseInt(btn.dataset.count || '0') || 0;
            const optimistic = isLiked ? rawCount + 1 : Math.max(0, rawCount - 1);
            btn.dataset.count = optimistic;
            if (countSpan) countSpan.textContent = fmtNum(optimistic);

            if (!postId) return;

            try {
                const res = await fetch(API_BASE + '/api/posts/' + postId + '/like', {
                    method: 'POST', headers: Auth.authHeaders()
                });
                if (res.ok) {
                    const data = await res.json();
                    // Đồng bộ với server
                    const serverCount = data.likesCount !== undefined ? data.likesCount : optimistic;
                    const serverLiked = data.isLiked !== undefined ? data.isLiked : isLiked;
                    btn.dataset.count = serverCount;
                    if (countSpan) countSpan.textContent = fmtNum(serverCount);
                    btn.classList.toggle('liked', serverLiked);
                    if (svg) {
                        svg.setAttribute('fill', serverLiked ? 'currentColor' : 'none');
                        svg.setAttribute('stroke', serverLiked ? 'none' : 'currentColor');
                    }
                } else {
                    // Revert nếu lỗi
                    btn.dataset.count = rawCount;
                    if (countSpan) countSpan.textContent = fmtNum(rawCount);
                    btn.classList.toggle('liked', !isLiked);
                    if (svg) {
                        svg.setAttribute('fill', !isLiked ? 'currentColor' : 'none');
                        svg.setAttribute('stroke', !isLiked ? 'none' : 'currentColor');
                    }
                }
            } catch {
                // Revert nếu mất mạng
                btn.dataset.count = rawCount;
                if (countSpan) countSpan.textContent = fmtNum(rawCount);
                btn.classList.toggle('liked', !isLiked);
                if (svg) {
                    svg.setAttribute('fill', !isLiked ? 'currentColor' : 'none');
                    svg.setAttribute('stroke', !isLiked ? 'none' : 'currentColor');
                }
            }
        }

        // Save
        async function saveAction(btn, e) {
            e.stopPropagation();
            if (!Auth.isLoggedIn()) {
                showAuthPopup('Đăng nhập để lưu bài viết này');
                return;
            }
            const postId = btn.dataset.pid;
            // Optimistic UI
            btn.classList.toggle('saved');
            const svg = btn.querySelector('svg');
            const isSaved = btn.classList.contains('saved');
            svg.setAttribute('fill', isSaved ? 'currentColor' : 'none');
            svg.setAttribute('stroke', isSaved ? 'none' : 'currentColor');

            if (postId) {
                try {
                    await fetch(API_BASE + '/api/posts/' + postId + '/save', {
                        method: 'POST', headers: Auth.authHeaders()
                    });
                } catch { /* giữ optimistic */ }
            }
        }

        // ═══════════════════════════════════════════════════════════
        //  OVERRIDE showPage để load profile khi vào trang profile
        // ═══════════════════════════════════════════════════════════
        

        // Khởi động
        applyAuthState();
        // Nếu đã đăng nhập từ trước, load profile từ cache ngay
        if (Auth.isLoggedIn()) {
            const cached = Auth.getProfile();
            if (cached) renderProfile(cached);
            else fetchAndRenderProfile();
        }
        loadFeed('foryou');

        // ═══════════════════════════════════════════════════════════
        //  WRITE POST ENGINE
        // ═══════════════════════════════════════════════════════════

        let _writeType = 'recipe'; // loại bài đang chọn

        // Ghi đè selectType để track loại + show/hide section phụ
        function selectType(el, type) {
            _writeType = type;
            document.querySelectorAll('.write-type-btn').forEach(b => b.classList.remove('active'));
            el.classList.add('active');

            // Ẩn cả 2 form trước
            document.getElementById('write-form-recipe').style.display = 'none';
            document.getElementById('write-form-review').style.display = 'none';

            if (type === 'review') {
                document.getElementById('write-form-review').style.display = 'flex';
            } else {
                document.getElementById('write-form-recipe').style.display = 'flex';
                // Ẩn/hiện section tuỳ loại
                document.getElementById('wr-recipe-extra').style.display = (type === 'recipe') ? 'contents' : 'none';
                document.getElementById('wr-location-extra').style.display = (type === 'location') ? 'contents' : 'none';
                // Đổi placeholder tiêu đề
                const titleInput = document.getElementById('wr-title');
                if (type === 'recipe') titleInput.placeholder = 'Ví dụ: Bún bò Huế chuẩn vị mẹ nấu';
                if (type === 'photo') titleInput.placeholder = 'Tiêu đề bài viết hoặc caption…';
                if (type === 'location') titleInput.placeholder = 'Tên địa điểm ăn uống yêu thích…';
            }
        }

        // Star picker đa nhóm
        function setStarGroup(groupId, n) {
            const picker = document.getElementById(groupId);
            if (!picker) return;
            picker.dataset.val = n;
            const spans = picker.querySelectorAll('span');
            spans.forEach((s, i) => {
                s.textContent = i < n ? '★' : '☆';
                s.style.color = i < n ? '#F4A96A' : '#ccc';
            });
        }

        // Khởi tạo star pickers về 5 sao
        ['sp-taste', 'sp-price', 'sp-space', 'sp-service'].forEach(id => setStarGroup(id, 5));

        // Helper hiển thị status
        function showStatus(elId, msg, ok) {
            const el = document.getElementById(elId);
            if (!el) return;
            el.textContent = msg;
            el.className = ok ? 'status-ok' : 'status-err';
            el.style.display = 'block';
            if (ok) setTimeout(() => { el.style.display = 'none'; }, 4000);
        }


        // ── ĐĂNG BÀI (recipe / photo / location) ─────────────────────
        function readFileAsBase64(input) {
            const file = input?.files?.[0];
            if (!file) return Promise.resolve(null);
            return new Promise(resolve => {
                const r = new FileReader();
                r.onload = e => resolve({ base64: e.target.result.split(',')[1], type: file.type, name: file.name });
                r.readAsDataURL(file);
            });
        }

        function previewWriteImage(input, previewId) {
            const file = input.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                const img = document.getElementById(previewId);
                img.src = e.target.result;
                img.style.display = 'block';
                const zone = input.nextElementSibling;
                if (zone) zone.textContent = '✅ ' + file.name;
            };
            reader.readAsDataURL(file);
        }
        async function submitPost() {
            if (!Auth.isLoggedIn()) { openAuthModal('login'); return; }

            const title = (document.getElementById('wr-title')?.value || '').trim();
            const content = (document.getElementById('wr-content')?.value || '').trim();

            if (!title && !content) {
                showStatus('wr-submit-status', '⚠️ Vui lòng nhập tiêu đề hoặc nội dung.', false);
                return;
            }
            if (_writeType === 'location' && !document.getElementById('wr-loc-name')?.value.trim()) {
                showStatus('wr-submit-status', '⚠️ Vui lòng nhập tên địa điểm.', false);
                return;
            }

            let recipeData = null;
            if (_writeType === 'recipe') {
                const ingredients = (document.getElementById('wr-ingredients')?.value || '').split('\n').map(s => s.trim()).filter(Boolean);
                const steps = (document.getElementById('wr-steps')?.value || '').split('\n').map(s => s.trim()).filter(Boolean);
                recipeData = JSON.stringify({
                    cookTime: document.getElementById('wr-cook-time')?.value.trim() || '',
                    servings: document.getElementById('wr-servings')?.value.trim() || '',
                    difficulty: document.getElementById('wr-difficulty')?.value || 'Dễ',
                    ingredients, steps
                });
            }

            const payload = {
                postType: _writeType,
                title: title || null,
                content: content || null,
                recipeData: recipeData,
                locationName: _writeType === 'location' ? (document.getElementById('wr-loc-name')?.value.trim() || null) : null,
                locationAddress: _writeType === 'location' ? (document.getElementById('wr-loc-addr')?.value.trim() || null) : null,
            };

            const btn = document.getElementById('wr-submit-btn');
            btn.disabled = true;
            btn.textContent = 'Đang đăng…';

            try {
                const token = Auth.getToken();
                if (!token) { openAuthModal('login'); return; }

                const res = await fetch(`${API_BASE}/api/posts`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify(payload)
                });
                const json = await res.json();

                if (!res.ok) {
                    showStatus('wr-submit-status', '❌ ' + (json.message || json.error || 'Đăng thất bại. HTTP ' + res.status), false);
                    return;
                }

                // Upload ảnh nếu có chọn file
                const imageFileInput = document.getElementById('wr-image-file');
                if (imageFileInput?.files?.[0] && json.data?.id) {
                    const imgData = await readFileAsBase64(imageFileInput);
                    if (imgData) {
                        await fetch(`${API_BASE}/api/posts/${json.data.id}/images/upload`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
                            body: JSON.stringify({ base64: imgData.base64, mimeType: imgData.type, fileName: imgData.name, displayOrder: 0 })
                        }).catch(() => { });
                    }
                }

                showStatus('wr-submit-status', '✅ Đăng bài thành công!', true);

                // Reset form
                ['wr-title', 'wr-content', 'wr-ingredients', 'wr-steps', 'wr-cook-time', 'wr-servings', 'wr-loc-name', 'wr-loc-addr']
                    .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
                const fi = document.getElementById('wr-image-file'); if (fi) fi.value = '';
                const pr = document.getElementById('wr-preview'); if (pr) { pr.src = ''; pr.style.display = 'none'; }

                setTimeout(() => { showPage('home'); loadFeed('foryou'); }, 1200);

            } catch (err) {
                showStatus('wr-submit-status', '❌ Lỗi: ' + err.message, false);
            } finally {
                btn.disabled = false;
                btn.textContent = 'Đăng bài ✓';
            }
        }
        // ── ĐĂNG REVIEW QUÁN ─────────────────────────────────────────
        async function submitReview() {
            if (!Auth.isLoggedIn()) { openAuthModal('login'); return; }

            const restaurantName = (document.getElementById('rv-name')?.value || '').trim();
            const address = (document.getElementById('rv-address')?.value || '').trim();
            const city = (document.getElementById('rv-city')?.value || '').trim();
            const priceRange = document.getElementById('rv-price')?.value || '';
            const content = (document.getElementById('rv-content')?.value || '').trim();
            const imageFileInput = document.getElementById('rv-image-file');

            if (!restaurantName) {
                showStatus('rv-submit-status', '⚠️ Vui lòng nhập tên quán.', false); return;
            }
            if (!address) {
                showStatus('rv-submit-status', '⚠️ Vui lòng nhập địa chỉ quán.', false); return;
            }

            const ratingTaste = parseInt(document.getElementById('sp-taste')?.dataset.val || 5);
            const ratingPrice = parseInt(document.getElementById('sp-price')?.dataset.val || 5);
            const ratingSpace = parseInt(document.getElementById('sp-space')?.dataset.val || 5);
            const ratingService = parseInt(document.getElementById('sp-service')?.dataset.val || 5);

            const btn = document.getElementById('rv-submit-btn');
            btn.disabled = true;
            btn.textContent = 'Đang đăng…';

            try {
                // Bước 1: Tạo bài post type=review (lưu vào Posts)
                const postPayload = {
                    postType: 'review',
                    title: `Review: ${restaurantName}`,
                    content: content || null,
                    locationName: restaurantName,
                    locationAddress: address
                };

                const postRes = await fetch(`${API_BASE}/api/posts`, {
                    method: 'POST',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify(postPayload)
                });
                const postJson = await postRes.json();

                if (!postRes.ok) {
                    showStatus('rv-submit-status', '❌ ' + (postJson.message || postJson.error || 'Đăng thất bại.'), false);
                    return;
                }

                // Bước 2: Tạo/tìm Restaurant rồi lưu Review chi tiết
                await fetch(`${API_BASE}/api/restaurants/submit`, {
                    method: 'POST',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({
                        name: restaurantName,
                        address: address,
                        city: city || null,
                        priceRange: priceRange || null,
                        ratingTaste,
                        ratingPrice,
                        ratingSpace,
                        ratingService,
                        content: content || null
                    })
                }).catch(() => { }); // Không block nếu endpoint chưa có

                // Upload ảnh từ file nếu có
                if (imageFileInput?.files?.[0] && postJson.data?.id) {
                    const imgData = await readFileAsBase64(imageFileInput);
                    if (imgData) {
                        await fetch(`${API_BASE}/api/posts/${postJson.data.id}/images/upload`, {
                            method: 'POST',
                            headers: Auth.authHeaders(),
                            body: JSON.stringify({ base64: imgData.base64, mimeType: imgData.type, fileName: imgData.name, displayOrder: 0 })
                        }).catch(() => { });
                    }
                }

                showStatus('rv-submit-status', '✅ Đã đăng review thành công!', true);
                resetReviewForm();

                setTimeout(() => {
                    showPage('home');
                    loadFeed('foryou');
                }, 1200);

            } catch (err) {
                showStatus('rv-submit-status', '❌ Lỗi kết nối: ' + err.message, false);
            } finally {
                btn.disabled = false;
                btn.textContent = 'Đăng review ✓';
            }
        }

        // Reset form sau khi đăng xong
        function resetWriteForm() {
            ['wr-title', 'wr-content', 'wr-ingredients', 'wr-steps',
                'wr-cook-time', 'wr-servings', 'wr-loc-name', 'wr-loc-addr', 'wr-image-url']
                .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
        }
        function resetReviewForm() {
            ['rv-name', 'rv-address', 'rv-city', 'rv-content', 'rv-image-url']
                .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
            document.getElementById('rv-price').value = '';
            ['sp-taste', 'sp-price', 'sp-space', 'sp-service'].forEach(id => setStarGroup(id, 5));
        }
        // ═══════════════════════════════════════════════════════════
        //  POST MENU: SỬA / XÓA
        // ═══════════════════════════════════════════════════════════

        let _ctxMenu = null;

        function togglePostMenu(e, postId, postType) {
            e.stopPropagation();
            // Đóng menu cũ nếu có
            if (_ctxMenu) { _ctxMenu.remove(); _ctxMenu = null; return; }

            const menu = document.createElement('div');
            menu.className = 'post-ctx-menu';
            menu.innerHTML = `
        <button onclick="openEditModal('${postId}');closeCtxMenu()">✏️ Chỉnh sửa bài</button>
        <button class="danger" onclick="confirmDeletePost('${postId}');closeCtxMenu()">🗑️ Xóa bài viết</button>
    `;

            // Vị trí menu theo nút bấm
            const rect = e.currentTarget.getBoundingClientRect();
            menu.style.top = (rect.bottom + 4) + 'px';
            menu.style.left = Math.min(rect.left, window.innerWidth - 180) + 'px';

            document.body.appendChild(menu);
            _ctxMenu = menu;

            // Đóng khi click ra ngoài
            setTimeout(() => {
                document.addEventListener('click', closeCtxMenu, { once: true });
            }, 10);
        }

        function closeCtxMenu() {
            if (_ctxMenu) { _ctxMenu.remove(); _ctxMenu = null; }
        }

        // XÓA BÀI
        async function confirmDeletePost(postId) {
            if (!confirm('Bạn có chắc muốn xóa bài viết này không?')) return;
            try {
                const res = await fetch(`${API_BASE}/api/posts/${postId}`, {
                    method: 'DELETE',
                    headers: Auth.authHeaders()
                });
                if (res.ok) {
                    // Xóa card khỏi DOM
                    const article = document.querySelector(`article.post[onclick*="${postId}"]`);
                    if (article) {
                        article.style.transition = 'opacity .3s';
                        article.style.opacity = '0';
                        setTimeout(() => article.remove(), 300);
                    }
                } else {
                    const j = await res.json().catch(() => ({}));
                    alert(j.error || 'Không thể xóa bài viết.');
                }
            } catch (err) {
                alert('Lỗi kết nối: ' + err.message);
            }
        }

        // CHỈNH SỬA BÀI — mở modal
        async function openEditModal(postId) {
            // Lấy dữ liệu bài hiện tại
            const res = await fetch(`${API_BASE}/api/posts/${postId}`, {
                headers: Auth.authHeaders()
            });
            if (!res.ok) { alert('Không thể tải bài viết.'); return; }
            const json = await res.json();
            const post = json.data;

            // Parse recipe nếu có
            let recipe = {};
            try { recipe = post.recipe || {}; } catch { }

            // Tạo modal edit
            const existing = document.getElementById('edit-post-modal');
            if (existing) existing.remove();

            const modal = document.createElement('div');
            modal.id = 'edit-post-modal';
            modal.style.cssText = `position:fixed;inset:0;z-index:700;background:rgba(0,0,0,.5);
        display:flex;align-items:center;justify-content:center;overflow-y:auto;padding:20px;`;

            modal.innerHTML = `
    <div style="background:#faf8f4;border-radius:20px;width:100%;max-width:620px;padding:28px;position:relative;max-height:90vh;overflow-y:auto;">
        <button onclick="document.getElementById('edit-post-modal').remove()"
            style="position:absolute;top:14px;right:16px;background:none;border:none;font-size:22px;cursor:pointer;color:var(--ink3);">✕</button>
        <div style="font-family:var(--serif);font-size:20px;font-weight:600;color:var(--ink);margin-bottom:18px;">✏️ Chỉnh sửa bài viết</div>

        <div class="write-label">Tiêu đề</div>
        <input id="ep-title" class="write-input" value="${(post.title || '').replace(/"/g, '&quot;')}" />

        <div class="write-label" style="margin-top:12px;">Nội dung</div>
        <textarea id="ep-content" class="write-textarea" style="min-height:80px;">${post.content || ''}</textarea>

        ${post.type === 'recipe' ? `
        <div class="write-label" style="margin-top:12px;">Nguyên liệu <span style="font-size:11px;color:var(--ink4);">(mỗi dòng 1 nguyên liệu)</span></div>
        <textarea id="ep-ingredients" class="write-textarea" style="min-height:80px;">${(recipe.ingredients || []).join('\n')}</textarea>

        <div class="write-label" style="margin-top:12px;">Các bước thực hiện <span style="font-size:11px;color:var(--ink4);">(mỗi dòng 1 bước)</span></div>
        <textarea id="ep-steps" class="write-textarea" style="min-height:100px;">${(recipe.steps || []).join('\n')}</textarea>
        ` : ''}

        <div id="ep-status" style="display:none;margin-top:10px;padding:10px 14px;border-radius:10px;font-size:13px;"></div>

        <div class="write-submit-row" style="margin-top:16px;">
            <button class="btn-cancel" onclick="document.getElementById('edit-post-modal').remove()">Huỷ</button>
            <button class="btn-submit" id="ep-save-btn" onclick="saveEditPost('${postId}','${post.type || 'photo'}')">Lưu thay đổi ✓</button>
        </div>
    </div>`;

            document.body.appendChild(modal);
            modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
        }

        // LƯU CHỈNH SỬA
        async function saveEditPost(postId, postType) {
            const title = (document.getElementById('ep-title')?.value || '').trim();
            const content = (document.getElementById('ep-content')?.value || '').trim();

            if (!title && !content) {
                showEpStatus('⚠️ Vui lòng nhập tiêu đề hoặc nội dung.', false); return;
            }

            let recipeData = null;
            if (postType === 'recipe') {
                const ingredients = (document.getElementById('ep-ingredients')?.value || '')
                    .split('\n').map(s => s.trim()).filter(Boolean);
                const steps = (document.getElementById('ep-steps')?.value || '')
                    .split('\n').map(s => s.trim()).filter(Boolean);
                recipeData = JSON.stringify({ ingredients, steps });
            }

            const btn = document.getElementById('ep-save-btn');
            btn.disabled = true; btn.textContent = 'Đang lưu…';

            try {
                const res = await fetch(`${API_BASE}/api/posts/${postId}`, {
                    method: 'PUT',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({ title, content, recipeData })
                });
                const json = await res.json();
                if (!res.ok) {
                    showEpStatus('❌ ' + (json.error || 'Lưu thất bại.'), false); return;
                }
                showEpStatus('✅ Đã lưu thành công!', true);
                setTimeout(() => {
                    document.getElementById('edit-post-modal')?.remove();
                    loadFeed(_currentFeedType); // reload feed
                }, 900);
            } catch (err) {
                showEpStatus('❌ Lỗi: ' + err.message, false);
            } finally {
                btn.disabled = false; btn.textContent = 'Lưu thay đổi ✓';
            }
        }

        function showEpStatus(msg, ok) {
            const el = document.getElementById('ep-status');
            if (!el) return;
            el.textContent = msg;
            el.className = ok ? 'status-ok' : 'status-err';
            el.style.display = 'block';
        }
        async function loadSavedPosts() {
            const grid = document.getElementById('saved-grid-real');
            if (!grid) return;
            grid.innerHTML = `<div style="padding:32px;text-align:center;color:var(--ink3);">Đang tải…</div>`;
            try {
                const res = await fetch(`${API_BASE}/api/posts/saved`, { headers: Auth.authHeaders() });
                const json = await res.json();
                const posts = json.data || [];
                if (posts.length === 0) {
                    grid.innerHTML = `<div style="padding:60px;text-align:center;">
                        <div style="font-size:40px;margin-bottom:12px;">🔖</div>
                        <div style="font-size:16px;color:var(--ink3);">Chưa có bài viết nào được lưu.</div>
                    </div>`;
                } else {
                    grid.innerHTML = posts.map(p => renderPostCard(p)).join('');
                }
            } catch (err) {
                grid.innerHTML = `<div style="padding:40px;text-align:center;color:var(--ink3);">Lỗi: ${err.message}</div>`;
            }
        }
        // ═══════════════════════════════════════════════════════════
        //  TÌM KIẾM
        // ═══════════════════════════════════════════════════════════
        let _searchTimer = null;

        function onSearchInput(val) {
            // Đồng bộ 2 ô search
            const s1 = document.getElementById('sidebar-search-input');
            const s2 = document.getElementById('explore-search-input');
            if (s1 && s1 !== document.activeElement) s1.value = val;
            if (s2 && s2 !== document.activeElement) s2.value = val;

            clearTimeout(_searchTimer);
            if (!val.trim()) {
                hideSearchResults(); return;
            }
            // Debounce 400ms
            _searchTimer = setTimeout(() => doSearch(val), 400);
        }

        async function doSearch(q) {
            q = (q || '').trim();
            if (!q) { hideSearchResults(); return; }

            // Chuyển sang trang Khám phá nếu chưa ở đó
            if (!document.getElementById('page-explore').classList.contains('active')) {
                showPage('explore');
            }

            // Đồng bộ input
            const s1 = document.getElementById('sidebar-search-input');
            const s2 = document.getElementById('explore-search-input');
            if (s1) s1.value = q;
            if (s2) s2.value = q;

            const container = document.getElementById('search-results-container');
            if (!container) return;
            container.style.display = 'block';
            container.innerHTML = '<div style="padding:24px;text-align:center;color:var(--ink3);">Đang tìm kiếm…</div>';

            // Ẩn các section mặc định khi đang search
            const defaultSections = document.querySelector('.category-grid')?.parentElement;

            try {
                const headers = Auth.isLoggedIn() ? Auth.authHeaders() : { 'Content-Type': 'application/json' };
                const res = await fetch(API_BASE + '/api/posts/search?q=' + encodeURIComponent(q) + '&limit=30', { headers });
                const json = await res.json();
                const posts = json.data || [];

                if (posts.length === 0) {
                    container.innerHTML = '<div style="padding:60px 24px;text-align:center;">' +
                        '<div style="font-size:40px;margin-bottom:12px;">🔍</div>' +
                        '<div style="font-family:var(--serif);font-size:18px;color:var(--ink);margin-bottom:6px;">Không tìm thấy kết quả</div>' +
                        '<div style="font-size:13px;color:var(--ink3);">Thử tìm với từ khóa khác.</div>' +
                        '</div>';
                    return;
                }

                container.innerHTML =
                    '<div style="padding:16px 24px 10px;font-family:var(--serif);font-size:16px;font-weight:500;color:var(--ink);">' +
                    '🔍 ' + posts.length + ' kết quả cho "' + q + '"</div>' +
                    posts.map(function (p) { return renderPostCard(p); }).join('');

            } catch (err) {
                container.innerHTML = '<div style="padding:24px;text-align:center;color:var(--ink3);">Lỗi tìm kiếm: ' + err.message + '</div>';
            }
        }

        function hideSearchResults() {
            const container = document.getElementById('search-results-container');
            if (container) container.style.display = 'none';
            const s1 = document.getElementById('sidebar-search-input');
            const s2 = document.getElementById('explore-search-input');
            if (s1) s1.value = '';
            if (s2) s2.value = '';
        }

        // Các pill filter trong sidebar gọi search
        document.querySelectorAll('.filter-pills .pill:not(.active)').forEach(function (pill) {
            pill.addEventListener('click', function () {
                doSearch(this.textContent.trim());
            });
        });

        // ── REPOST ────────────────────────────────────────────────
        async function repostAction(btn, e) {
            e.stopPropagation();
            if (!Auth.isLoggedIn()) { openAuthModal('login'); return; }
            const postId = btn.dataset.pid;
            try {
                const res = await fetch(API_BASE + '/api/posts/' + postId + '/repost', {
                    method: 'POST',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({ comment: null })
                });
                const json = await res.json();
                if (json.isReposted) {
                    btn.classList.add('reposted');
                    btn.innerHTML = btn.innerHTML.replace('Đăng lại', 'Đã đăng lại');
                } else {
                    btn.classList.remove('reposted');
                    btn.innerHTML = btn.innerHTML.replace('Đã đăng lại', 'Đăng lại');
                }
            } catch (err) { console.error('Repost error:', err); }
        }

        function switchProfileTab(el, filter) {
            document.querySelectorAll('.profile-tab').forEach(t => t.classList.remove('active'));
            el.classList.add('active');
            if (filter === 'repost') {
                loadProfileReposts();
            } else {
                loadProfilePosts(filter);
            }
        }

        async function loadProfileReposts() {
            const grid = document.getElementById('profile-posts-grid');
            if (!grid) return;
            grid.innerHTML = '<div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--ink3);">Đang tải…</div>';
            try {
                const u = Auth.getUser();
                const userId = u.userId || u.UserId;
                const headers = Auth.isLoggedIn() ? Auth.authHeaders() : { 'Content-Type': 'application/json' };
                const res = await fetch(API_BASE + '/api/posts/reposts/user/' + userId, { headers });
                const json = await res.json();
                const posts = json.data || [];
                if (posts.length === 0) {
                    grid.innerHTML = '<div style="grid-column:1/-1;padding:60px;text-align:center;">' +
                        '<div style="font-size:36px;margin-bottom:12px;">🔁</div>' +
                        '<div style="font-size:15px;color:var(--ink3);">Chưa có bài đăng lại nào.</div></div>';
                    return;
                }
                // Hiện dạng feed thay vì grid thumbnail
                grid.style.display = 'block';
                grid.innerHTML = posts.map(function (p) { return renderPostCard(p); }).join('');
            } catch (err) {
                grid.innerHTML = '<div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--ink3);">Lỗi: ' + err.message + '</div>';
            }
        }
        // ═══════════════════════════════════════════════════════════
        //  ADMIN PANEL
        // ═══════════════════════════════════════════════════════════

        // Kiểm tra và hiện nút Admin sau khi đăng nhập
        function checkAdminAccess() {
            if (!Auth.isLoggedIn()) return;
            fetch(API_BASE + '/api/admin/stats', { headers: Auth.authHeaders() })
                .then(r => {
                    if (r.ok) {
                        const wrap = document.getElementById('nav-admin-wrap');
                        if (wrap) wrap.style.display = 'block';
                    }
                }).catch(() => { });
        }

        function switchAdminTab(el, tab) {
            document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
            if (el) el.classList.add('active');
            const content = document.getElementById('admin-main-content');
            content.innerHTML = '<div style="padding:32px;text-align:center;color:var(--ink3);">Đang tải…</div>';

            if (tab === 'stats') adminLoadStats();
            else if (tab === 'users') adminLoadUsers();
            else if (tab === 'posts') adminLoadPosts();
            else if (tab === 'restaurants') adminLoadRestaurants();
        }

        // ── THỐNG KÊ ─────────────────────────────────────────────
        async function adminLoadStats() {
            const content = document.getElementById('admin-main-content');
            try {
                const res = await fetch(API_BASE + '/api/admin/stats', { headers: Auth.authHeaders() });
                const json = await res.json();
                const s = json.data;
                document.getElementById('admin-last-updated').textContent = 'Cập nhật: ' + new Date().toLocaleTimeString('vi-VN');
                content.innerHTML =
                    '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;margin-bottom:24px;">' +
                    adminStatCard('👥', s.totalUsers, 'Người dùng') +
                    adminStatCard('📝', s.totalPosts, 'Bài viết') +
                    adminStatCard('💬', s.totalComments, 'Bình luận') +
                    adminStatCard('❤️', s.totalLikes, 'Lượt thích') +
                    adminStatCard('🔖', s.totalSaves, 'Lượt lưu') +
                    adminStatCard('🔁', s.totalReposts, 'Đăng lại') +
                    adminStatCard('🍳', s.totalRecipes, 'Công thức') +
                    adminStatCard('⭐', s.totalReviews, 'Đánh giá') +
                    adminStatCard('🏪', s.totalRestaurants, 'Nhà hàng') +
                    '</div>' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
                    '<div class="admin-stat-card" style="background:linear-gradient(135deg,#FFF7ED,#FDEBD0);">' +
                    '<div class="admin-stat-num" style="color:var(--orange);">+' + s.postsThisWeek + '</div>' +
                    '<div class="admin-stat-label">Bài viết tuần này</div></div>' +
                    '<div class="admin-stat-card" style="background:linear-gradient(135deg,#F0FDF4,#DCFCE7);">' +
                    '<div class="admin-stat-num" style="color:#16a34a;">+' + s.newUsersThisWeek + '</div>' +
                    '<div class="admin-stat-label">Người dùng mới tuần này</div></div>' +
                    '</div>';
            } catch (err) {
                content.innerHTML = '<div style="color:#DC2626;padding:20px;">Lỗi tải thống kê: ' + err.message + '</div>';
            }
        }

        function adminStatCard(icon, num, label) {
            return '<div class="admin-stat-card"><div style="font-size:22px;">' + icon + '</div>' +
                '<div class="admin-stat-num">' + (num || 0) + '</div>' +
                '<div class="admin-stat-label">' + label + '</div></div>';
        }

        // ── NGƯỜI DÙNG ────────────────────────────────────────────
        async function adminLoadUsers() {
            const content = document.getElementById('admin-main-content');
            try {
                const res = await fetch(API_BASE + '/api/admin/users', { headers: Auth.authHeaders() });
                const json = await res.json();
                const users = json.data || [];
                let html = '<div style="margin-bottom:12px;font-size:13px;color:var(--ink3);">Tổng: <b>' + users.length + '</b> tài khoản</div>' +
                    '<table class="admin-table"><thead><tr>' +
                    '<th>Người dùng</th><th>Username</th><th>Email</th>' +
                    '<th>Bài đăng</th><th>Ngày tham gia</th><th>Hành động</th>' +
                    '</tr></thead><tbody>';
                users.forEach(function (u) {
                    const isAdmin = u.isAdmin || u.IsAdmin;
                    html += '<tr>' +
                        '<td><b>' + (u.fullName || u.FullName) + '</b>' + (isAdmin ? ' 🛡️' : '') + '</td>' +
                        '<td>@' + (u.username || u.Username) + '</td>' +
                        '<td>' + (u.email || u.Email) + '</td>' +
                        '<td>' + (u.postsCount || u.PostsCount || 0) + '</td>' +
                        '<td>' + new Date(u.createdAt || u.CreatedAt).toLocaleDateString('vi-VN') + '</td>' +
                        '<td>' + (!isAdmin
                            ? '<button class="admin-btn-danger" onclick="adminBanUser(' + (u.userId || u.UserId) + ',\'' + (u.username || u.Username) + '\')">🚨 Xóa tài khoản</button>'
                            : '<span style="color:#16a34a;font-size:12px;">Admin</span>') +
                        '</td></tr>';
                });
                html += '</tbody></table>';
                content.innerHTML = html;
            } catch (err) {
                content.innerHTML = '<div style="color:#DC2626;padding:20px;">Lỗi: ' + err.message + '</div>';
            }
        }

        async function adminBanUser(userId, username) {
            if (!confirm('Xóa vĩnh viễn tài khoản @' + username + '? Toàn bộ bài viết sẽ bị xóa!')) return;
            try {
                const res = await fetch(API_BASE + '/api/admin/users/' + userId, {
                    method: 'DELETE', headers: Auth.authHeaders()
                });
                if (res.ok) { alert('Đã xóa tài khoản @' + username); adminLoadUsers(); }
                else { const j = await res.json(); alert(j.message || 'Lỗi xóa tài khoản'); }
            } catch (err) { alert('Lỗi: ' + err.message); }
        }

        // ── BÀI VIẾT ─────────────────────────────────────────────
        async function adminLoadPosts() {
            const content = document.getElementById('admin-main-content');
            try {
                const res = await fetch(API_BASE + '/api/admin/posts', { headers: Auth.authHeaders() });
                const json = await res.json();
                const posts = json.data || [];
                let html = '<div style="margin-bottom:12px;font-size:13px;color:var(--ink3);">Tổng: <b>' + posts.length + '</b> bài viết</div>' +
                    '<table class="admin-table"><thead><tr>' +
                    '<th>Tiêu đề / Nội dung</th><th>Tác giả</th><th>Loại</th>' +
                    '<th>❤️</th><th>💬</th><th>Ngày đăng</th><th>Xóa</th>' +
                    '</tr></thead><tbody>';
                posts.forEach(function (p) {
                    const title = (p.title || p.content || '').substring(0, 40) + '…';
                    const author = p.author ? (p.author.name || p.author.username) : '—';
                    html += '<tr>' +
                        '<td title="' + (p.title || p.content || '') + '">' + title + '</td>' +
                        '<td>@' + author + '</td>' +
                        '<td><span style="font-size:11px;background:var(--orange-pale);color:var(--orange);padding:2px 7px;border-radius:10px;">' + (p.type || '—') + '</span></td>' +
                        '<td>' + (p.likesCount || 0) + '</td>' +
                        '<td>' + (p.commentsCount || 0) + '</td>' +
                        '<td>' + new Date(p.createdAt).toLocaleDateString('vi-VN') + '</td>' +
                        '<td><button class="admin-btn-danger" onclick="adminDeletePost(' + p.id + ')">🗑️ Xóa</button></td>' +
                        '</tr>';
                });
                html += '</tbody></table>';
                content.innerHTML = html;
            } catch (err) {
                content.innerHTML = '<div style="color:#DC2626;padding:20px;">Lỗi: ' + err.message + '</div>';
            }
        }

        async function adminDeletePost(postId) {
            if (!confirm('Xóa bài viết này? Hành động không thể hoàn tác.')) return;
            try {
                const res = await fetch(API_BASE + '/api/admin/posts/' + postId, {
                    method: 'DELETE', headers: Auth.authHeaders()
                });
                if (res.ok) { alert('Đã xóa bài viết.'); adminLoadPosts(); }
                else { const j = await res.json(); alert(j.message || 'Lỗi xóa bài'); }
            } catch (err) { alert('Lỗi: ' + err.message); }
        }

        // ── NHÀ HÀNG ─────────────────────────────────────────────
        async function adminLoadRestaurants() {
            const content = document.getElementById('admin-main-content');
            try {
                const res = await fetch(API_BASE + '/api/restaurants', { headers: Auth.authHeaders() });
                const json = await res.json();
                const list = Array.isArray(json) ? json : (json.data || []);
                let html = '<div style="margin-bottom:16px;">' +
                    '<button class="admin-btn-primary" onclick="adminShowAddRestaurant()">+ Thêm nhà hàng</button></div>' +
                    '<div id="admin-restaurant-form" style="display:none;background:white;border:1px solid var(--border);border-radius:14px;padding:20px;margin-bottom:16px;">' +
                    '<div style="font-weight:500;margin-bottom:12px;">➕ Thêm nhà hàng mới</div>' +
                    '<input id="ar-name" class="write-input" placeholder="Tên nhà hàng *" style="margin-bottom:8px;" />' +
                    '<input id="ar-address" class="write-input" placeholder="Địa chỉ" style="margin-bottom:8px;" />' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">' +
                    '<input id="ar-city" class="write-input" placeholder="Thành phố" />' +
                    '<input id="ar-phone" class="write-input" placeholder="Số điện thoại" /></div>' +
                    '<input id="ar-hours" class="write-input" placeholder="Giờ mở cửa (vd: 7:00–22:00)" style="margin-bottom:8px;" />' +
                    '<select id="ar-price" class="write-input" style="margin-bottom:12px;">' +
                    '<option value="">-- Khoảng giá --</option>' +
                    '<option value="&lt;50k">Dưới 50k</option><option value="50k-100k">50k–100k</option>' +
                    '<option value="100k-200k">100k–200k</option><option value="200k+">Trên 200k</option></select>' +
                    '<div style="display:flex;gap:8px;">' +
                    '<button class="admin-btn-primary" onclick="adminSaveRestaurant()">Lưu</button>' +
                    '<button onclick="adminShowAddRestaurant()" style="padding:8px 16px;border:1px solid var(--border);border-radius:10px;background:none;cursor:pointer;font-family:var(--sans);font-size:13px;">Huỷ</button>' +
                    '</div></div>' +
                    '<table class="admin-table"><thead><tr>' +
                    '<th>Tên</th><th>Địa chỉ</th><th>Giờ mở cửa</th><th>Giá</th><th>⭐</th><th>Xóa</th>' +
                    '</tr></thead><tbody>';
                list.forEach(function (r) {
                    html += '<tr>' +
                        '<td><b>' + (r.name || r.Name) + '</b></td>' +
                        '<td>' + (r.address || r.Address || '—') + '</td>' +
                        '<td>' + (r.openingHours || r.OpeningHours || '—') + '</td>' +
                        '<td>' + (r.priceRange || r.PriceRange || '—') + '</td>' +
                        '<td>' + ((r.avgRating || r.AvgRating || 0).toFixed ? (r.avgRating || r.AvgRating || 0).toFixed(1) : '0.0') + '</td>' +
                        '<td><button class="admin-btn-danger" onclick="adminDeleteRestaurant(' + (r.restaurantId || r.RestaurantId) + ')">🗑️</button></td>' +
                        '</tr>';
                });
                html += '</tbody></table>';
                content.innerHTML = html;
            } catch (err) {
                content.innerHTML = '<div style="color:#DC2626;padding:20px;">Lỗi: ' + err.message + '</div>';
            }
        }

        function adminShowAddRestaurant() {
            const form = document.getElementById('admin-restaurant-form');
            if (form) form.style.display = form.style.display === 'none' ? 'block' : 'none';
        }

        async function adminSaveRestaurant() {
            const name = document.getElementById('ar-name')?.value.trim();
            if (!name) { alert('Vui lòng nhập tên nhà hàng.'); return; }
            try {
                const res = await fetch(API_BASE + '/api/admin/restaurants', {
                    method: 'POST', headers: Auth.authHeaders(),
                    body: JSON.stringify({
                        Name: name,
                        Address: document.getElementById('ar-address')?.value.trim(),
                        City: document.getElementById('ar-city')?.value.trim(),
                        Phone: document.getElementById('ar-phone')?.value.trim(),
                        OpeningHours: document.getElementById('ar-hours')?.value.trim(),
                        PriceRange: document.getElementById('ar-price')?.value
                    })
                });
                if (res.ok) { alert('Đã thêm nhà hàng!'); adminLoadRestaurants(); }
                else { const j = await res.json(); alert(j.message || 'Lỗi thêm nhà hàng'); }
            } catch (err) { alert('Lỗi: ' + err.message); }
        }

        async function adminDeleteRestaurant(id) {
            if (!confirm('Xóa nhà hàng này?')) return;
            try {
                const res = await fetch(API_BASE + '/api/admin/restaurants/' + id, {
                    method: 'DELETE', headers: Auth.authHeaders()
                });
                if (res.ok) { alert('Đã xóa nhà hàng.'); adminLoadRestaurants(); }
            } catch (err) { alert('Lỗi: ' + err.message); }
        }

        // Gọi checkAdminAccess sau khi applyAuthState
        const _origApplyAuthState = applyAuthState;
        applyAuthState = function () {
            _origApplyAuthState();
            if (Auth.isLoggedIn()) checkAdminAccess();
        };
    </script>

    <!-- ===== AUTH MODAL ===== -->
    <div id="auth-modal" onclick="handleModalBgClick(event)">
        <div class="auth-box" style="position:relative;">
            <button class="auth-close" onclick="closeAuthModal()">×</button>
            <div class="auth-logo-wrap">
                <span style="width:9px;height:9px;border-radius:50%;background:var(--orange);display:inline-block;"></span>
                foodie
            </div>
            <div class="auth-sub">Chia sẻ ẩm thực · Khám phá vị ngon</div>

            <div class="auth-tabs">
                <button class="auth-tab-btn active" id="atab-login"    onclick="switchAuthTab('login')">Đăng nhập</button>
                <button class="auth-tab-btn"         id="atab-register" onclick="switchAuthTab('register')">Đăng ký</button>
            </div>

            <!-- Đăng nhập -->
            <div class="auth-form-panel active" id="apanel-login">
                <div id="login-msg" class="auth-msg"></div>
                <div class="auth-field">
                    <label>Tên đăng nhập</label>
                    <input class="auth-input" id="li-username" type="text" placeholder="username" autocomplete="username" />
                </div>
                <div class="auth-field">
                    <label>Mật khẩu</label>
                    <input class="auth-input" id="li-password" type="password" placeholder="••••••" autocomplete="current-password" />
                </div>
                <button class="auth-submit" id="li-btn" onclick="doLogin()">Đăng nhập</button>
            </div>

            <!-- Đăng ký -->
            <div class="auth-form-panel" id="apanel-register">
                <div id="reg-msg" class="auth-msg"></div>
                <div class="auth-field">
                    <label>Họ và tên</label>
                    <input class="auth-input" id="re-fullname" type="text" placeholder="Nguyễn Văn A" />
                </div>
                <div class="auth-field">
                    <label>Tên đăng nhập</label>
                    <input class="auth-input" id="re-username" type="text" placeholder="minhtucooks" />
                </div>
                <div class="auth-field">
                    <label>Email</label>
                    <input class="auth-input" id="re-email" type="email" placeholder="email@example.com" />
                </div>
                <div class="auth-field">
                    <label>Mật khẩu (tối thiểu 6 ký tự)</label>
                    <input class="auth-input" id="re-password" type="password" placeholder="••••••" autocomplete="new-password" />
                </div>
                <button class="auth-submit" id="re-btn" onclick="doRegister()">Tạo tài khoản</button>
            </div>
        </div>
    </div>

    <!-- ===== AUTH REQUIRED POPUP ===== -->
    <div id="auth-required-popup">
        <span class="popup-msg" id="popup-msg-text">Bạn cần đăng nhập để tiếp tục</span>
        <button class="popup-login" onclick="hideAuthPopup();openAuthModal('login')">Đăng nhập</button>
        <button class="popup-register" onclick="hideAuthPopup();openAuthModal('register')">Đăng ký</button>
    </div>

<script>
 
// ── Admin tab switch ──────────────────────────────────────────
    function adminSwitchTab(tab) {
        document.querySelectorAll('.admin-tab').forEach(b =>
            b.classList.toggle('active', b.dataset.tab === tab)
        );
        document.querySelectorAll('[id^="anav-"]').forEach(b => b.classList.remove('active'));
        const anavEl = document.getElementById('anav-' + tab);
        if (anavEl) anavEl.classList.add('active');
    const content = document.getElementById('admin-main-content');
    if (content) content.innerHTML =
        '<div style="padding:32px;text-align:center;color:var(--ink3);">Đang tải…</div>';

    if (tab === 'stats')       adminLoadStats();
    else if (tab === 'posts')  adminLoadPosts();
    else if (tab === 'users')  adminLoadUsers();
}

// ── Thống kê (UC17) ──────────────────────────────────────────
async function adminLoadStats() {
    const el = document.getElementById('admin-main-content');
    try {
        const res = await fetch(API_BASE + '/api/admin/stats', { headers: Auth.authHeaders() });
        if (!res.ok) throw new Error('HTTP ' + res.status + ' – bạn có quyền admin không?');
        const json = await res.json();
        const s = json.data || {};
        el.innerHTML = `
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:14px;margin-bottom:24px;">
            <div class="admin-stat-card">
              <div class="admin-stat-num">${fmtNum(s.totalUsers||0)}</div>
              <div class="admin-stat-label">👤 Người dùng</div>
            </div>
            <div class="admin-stat-card">
              <div class="admin-stat-num">${fmtNum(s.totalPosts||0)}</div>
              <div class="admin-stat-label">📝 Bài viết</div>
            </div>
            <div class="admin-stat-card">
              <div class="admin-stat-num">${fmtNum(s.totalLikes||0)}</div>
              <div class="admin-stat-label">❤️ Lượt thích</div>
            </div>
            <div class="admin-stat-card">
              <div class="admin-stat-num">${fmtNum(s.totalComments||0)}</div>
              <div class="admin-stat-label">💬 Bình luận</div>
            </div>
            <div class="admin-stat-card">
              <div class="admin-stat-num">${fmtNum(s.postsToday||0)}</div>
              <div class="admin-stat-label">📅 Bài hôm nay</div>
            </div>
            <div class="admin-stat-card">
              <div class="admin-stat-num">${fmtNum(s.newUsersThisWeek||0)}</div>
              <div class="admin-stat-label">🆕 User tuần này</div>
            </div>
          </div>
          <div style="background:white;border:1px solid var(--border);border-radius:12px;padding:14px 16px;font-size:13px;color:var(--ink3);">
            📊 Cập nhật lúc ${new Date().toLocaleTimeString('vi-VN')}
          </div>`;
    } catch (err) {
        el.innerHTML = `<p style="color:var(--red);padding:20px;">⚠️ Lỗi: ${err.message}</p>`;
    }
}

// ── Quản lý bài viết (UC15) ───────────────────────────────────
async function adminLoadPosts() {
    const el = document.getElementById('admin-main-content');
    try {
        const res = await fetch(API_BASE + '/api/admin/posts?limit=40', { headers: Auth.authHeaders() });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        const posts = json.data || [];
        if (!posts.length) {
            el.innerHTML = '<p style="padding:24px;color:var(--ink3);">Chưa có bài viết nào.</p>';
            return;
        }
        let html = `<table class="admin-table">
          <tr>
            <th>Tiêu đề / Nội dung</th>
            <th>Tác giả</th>
            <th>Loại</th>
            <th>❤️</th>
            <th>Ngày đăng</th>
            <th>Thao tác</th>
          </tr>`;
        posts.forEach(p => {
            const title = ((p.title || p.content || '')).substring(0, 55) + ((p.title || p.content || '').length > 55 ? '…' : '') || '(Không có tiêu đề)';
            const author = (p.author && p.author.username) ? p.author.username : '?';
            const date   = p.createdAt ? new Date(p.createdAt).toLocaleDateString('vi-VN') : '';
            html += `<tr>
              <td title="${(p.title||'').replace(/"/g,'')}">${title}</td>
              <td>@${author}</td>
              <td><span style="background:var(--orange-pale);color:var(--orange);padding:2px 8px;border-radius:6px;font-size:11px;">${p.type||'photo'}</span></td>
              <td>${p.likesCount||0}</td>
              <td>${date}</td>
              <td><button class="admin-btn-danger" onclick="adminDeletePost(${p.id})">🗑 Xóa</button></td>
            </tr>`;
        });
        html += '</table>';
        el.innerHTML = html;
    } catch (err) {
        el.innerHTML = `<p style="color:var(--red);padding:20px;">⚠️ Lỗi: ${err.message}</p>`;
    }
}

// ── Quản lý người dùng (UC16) ─────────────────────────────────
async function adminLoadUsers() {
    const el = document.getElementById('admin-main-content');
    try {
        const res = await fetch(API_BASE + '/api/admin/users', { headers: Auth.authHeaders() });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        const users = json.data || [];
        let html = `<table class="admin-table">
          <tr>
            <th>Họ tên</th>
            <th>Username</th>
            <th>Email</th>
            <th>Bài viết</th>
            <th>Vai trò</th>
            <th>Ngày tạo</th>
            <th>Thao tác</th>
          </tr>`;
        const me = Auth.getUser();
        const myId = me ? (me.userId || me.UserId) : -1;
        users.forEach(u => {
            const uid  = u.userId || u.UserId;
            const date = u.createdAt ? new Date(u.createdAt).toLocaleDateString('vi-VN') : '';
            const roleBadge = (u.role||'user') === 'admin'
                ? `<span style="background:#FEF9C3;color:#92400E;padding:2px 8px;border-radius:6px;font-size:11px;">👑 admin</span>`
                : `<span style="background:var(--cream2);color:var(--ink3);padding:2px 8px;border-radius:6px;font-size:11px;">user</span>`;
            const canDelete = uid !== myId && (u.role||'user') !== 'admin';
            const action = canDelete
                ? `<button class="admin-btn-danger" onclick="adminDeleteUser(${uid})">🚫 Xóa</button>`
                : `<span style="color:var(--ink4);font-size:12px;">—</span>`;
            html += `<tr>
              <td><b>${u.fullName||u.FullName||''}</b></td>
              <td>@${u.username||u.Username||''}</td>
              <td>${u.email||u.Email||''}</td>
              <td>${u.postsCount||0}</td>
              <td>${roleBadge}</td>
              <td>${date}</td>
              <td>${action}</td>
            </tr>`;
        });
        html += '</table>';
        el.innerHTML = html;
    } catch (err) {
        el.innerHTML = `<p style="color:var(--red);padding:20px;">⚠️ Lỗi: ${err.message}</p>`;
    }
}

// ── Xóa bài viết ─────────────────────────────────────────────
async function adminDeletePost(postId) {
    if (!confirm('Xóa bài viết này khỏi hệ thống?')) return;
    try {
        const res = await fetch(API_BASE + '/api/admin/posts/' + postId, {
            method: 'DELETE', headers: Auth.authHeaders()
        });
        if (res.ok) { alert('✅ Đã xóa bài viết.'); adminLoadPosts(); }
        else { const j = await res.json().catch(()=>({})); alert('Lỗi: ' + (j.message||j.error||res.status)); }
    } catch (err) { alert('Lỗi: ' + err.message); }
}

// ── Xóa người dùng ───────────────────────────────────────────
async function adminDeleteUser(userId) {
    if (!confirm('Xóa tài khoản này? Toàn bộ bài viết sẽ bị xóa. Không thể hoàn tác!')) return;
    try {
        const res = await fetch(API_BASE + '/api/admin/users/' + userId, {
            method: 'DELETE', headers: Auth.authHeaders()
        });
        if (res.ok) { alert('✅ Đã xóa tài khoản.'); adminLoadUsers(); }
        else { const j = await res.json().catch(()=>({})); alert('Lỗi: ' + (j.message||j.error||res.status)); }
    } catch (err) { alert('Lỗi: ' + err.message); }
}

// ── Hàm cũ switchAdminTab (alias để không lỗi nếu còn tham chiếu) ──
    function switchAdminTab(tab) { adminSwitchTab(tab); }
</script>
</body>
</html>