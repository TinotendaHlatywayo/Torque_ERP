<?php

namespace App\Support;

use RuntimeException;
use SimpleXMLElement;
use ZipArchive;

/**
 * Minimal reader for the tabular files the catalogue import accepts.
 *
 * CSV/TSV are parsed with the native fgetcsv() reader. XLSX is read directly
 * from its zip container (shared strings plus the first worksheet) so that no
 * spreadsheet dependency is needed.
 */
final class TabularFile
{
    /**
     * @return list<list<string>>
     */
    public static function read(string $path, string $extension): array
    {
        return match (strtolower($extension)) {
            'xlsx' => self::readXlsx($path),
            default => self::readDelimited($path),
        };
    }

    /**
     * @return list<list<string>>
     */
    private static function readDelimited(string $path): array
    {
        $contents = file_get_contents($path);

        if ($contents === false) {
            throw new RuntimeException('The uploaded file could not be read.');
        }

        $contents = preg_replace('/^\xEF\xBB\xBF/', '', $contents) ?? $contents;
        $firstLine = strtok($contents, "\n") ?: '';
        $delimiter = self::detectDelimiter($firstLine);

        $handle = fopen('php://temp', 'r+');

        if ($handle === false) {
            throw new RuntimeException('The uploaded file could not be read.');
        }

        fwrite($handle, $contents);
        rewind($handle);

        $rows = [];

        while (($row = fgetcsv($handle, 0, $delimiter, '"', '')) !== false) {
            $rows[] = array_map(
                fn ($value): string => trim((string) $value),
                $row,
            );
        }

        fclose($handle);

        return $rows;
    }

    private static function detectDelimiter(string $line): string
    {
        $candidates = [',' => substr_count($line, ','), ';' => substr_count($line, ';'), "\t" => substr_count($line, "\t")];
        arsort($candidates);
        $delimiter = array_key_first($candidates);

        return ($delimiter !== null && $candidates[$delimiter] > 0) ? $delimiter : ',';
    }

    /**
     * @return list<list<string>>
     */
    private static function readXlsx(string $path): array
    {
        $zip = new ZipArchive;

        if ($zip->open($path) !== true) {
            throw new RuntimeException('The uploaded spreadsheet could not be opened.');
        }

        $sharedStrings = [];
        $sharedXml = $zip->getFromName('xl/sharedStrings.xml');

        if ($sharedXml !== false) {
            $shared = simplexml_load_string($sharedXml);

            if ($shared instanceof SimpleXMLElement) {
                foreach ($shared->si as $item) {
                    $text = (string) $item->t;

                    foreach ($item->r as $run) {
                        $text .= (string) $run->t;
                    }

                    $sharedStrings[] = $text;
                }
            }
        }

        $sheetXml = $zip->getFromName('xl/worksheets/sheet1.xml');
        $zip->close();

        if ($sheetXml === false) {
            throw new RuntimeException('The spreadsheet has no readable worksheet.');
        }

        $sheet = simplexml_load_string($sheetXml);

        if (! $sheet instanceof SimpleXMLElement) {
            throw new RuntimeException('The spreadsheet could not be parsed.');
        }

        $rows = [];

        foreach ($sheet->sheetData->row as $row) {
            $cells = [];

            foreach ($row->c as $cell) {
                $reference = (string) $cell['r'];
                $column = preg_replace('/\d+/', '', $reference) ?? '';
                $index = self::columnIndex($column);
                $type = (string) $cell['t'];
                $value = (string) $cell->v;

                if ($type === 's') {
                    $value = $sharedStrings[(int) $value] ?? '';
                } elseif ($type === 'inlineStr') {
                    $value = (string) ($cell->is->t ?? '');
                }

                $cells[$index] = $value;
            }

            if ($cells === []) {
                $rows[] = [];

                continue;
            }

            $max = max(array_keys($cells));
            $line = [];

            for ($index = 0; $index <= $max; $index++) {
                $line[] = $cells[$index] ?? '';
            }

            $rows[] = $line;
        }

        return $rows;
    }

    private static function columnIndex(string $letters): int
    {
        $index = 0;

        foreach (str_split(strtoupper($letters)) as $letter) {
            $index = ($index * 26) + (ord($letter) - 64);
        }

        return max(0, $index - 1);
    }
}
