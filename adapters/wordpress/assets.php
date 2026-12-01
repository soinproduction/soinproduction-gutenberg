<?php
	/** Public compiled assets only; no WordPress bootstrap or source-file access. */
	$asset = ltrim( $_SERVER['PATH_INFO'] ?? '', '/' );
	if ( ! preg_match( '~^(?:runtime\.js|site\.css|chunks/[A-Za-z0-9_-]+\.js|images/[A-Za-z0-9_-]+\.png|sections/[a-z0-9-]+\.css|sections/assets/[a-f0-9]{12}\.(?:png|jpe?g|webp|avif|gif|svg|woff2?))$~D', $asset ) ) {
		http_response_code( 404 );
		exit;
	}
	$file = __DIR__ . '/' . $asset;
	if ( ! is_file( $file ) ) {
		http_response_code( 404 );
		exit;
	}
	$gzip = is_file( $file . '.gz' ) && preg_match( '/(?:^|,)\s*gzip\s*(?:;\s*q=(?!0(?:\.0*)?(?:\s*,|$))[^,]+)?(?:,|$)/i', $_SERVER['HTTP_ACCEPT_ENCODING'] ?? '' );
	$etag = '"' . filemtime( $file ) . '-' . filesize( $file ) . ( $gzip ? '-gzip' : '' ) . '"';
	header( 'ETag: ' . $etag );
	header( 'Vary: Accept-Encoding' );
	header( 'Cache-Control: public, max-age=' . ( (str_starts_with( $asset, 'chunks/' ) || str_starts_with($asset, 'sections/')) ? '31536000, immutable' : '3600' ) );
	header( 'X-Content-Type-Options: nosniff' );
	if ( ( $_SERVER['HTTP_IF_NONE_MATCH'] ?? '' ) === $etag ) {
		http_response_code( 304 );
		exit;
	}
	$types = ['js'=>'application/javascript; charset=UTF-8','css'=>'text/css; charset=UTF-8','png'=>'image/png','jpg'=>'image/jpeg','jpeg'=>'image/jpeg','gif'=>'image/gif','svg'=>'image/svg+xml','webp'=>'image/webp','avif'=>'image/avif','woff'=>'font/woff','woff2'=>'font/woff2'];
	header('Content-Type: ' . $types[pathinfo($asset, PATHINFO_EXTENSION)]);
	if ( $gzip ) {
		header( 'Content-Encoding: gzip' );
		$file .= '.gz';
	}
	header( 'Content-Length: ' . filesize( $file ) );
	if ( ( $_SERVER['REQUEST_METHOD'] ?? 'GET' ) !== 'HEAD' ) {
		readfile( $file );
	}
