/**
 * Path: src/app/api/apply/route.ts
 * Deskripsi: API untuk menangani proses lamaran kandidat.
 * Perbaikan: Sinkronisasi kolom job_opening_id dan penanganan UUID (Hapus parseInt).
 */

import { NextResponse, NextRequest } from "next/server";
import pool from "@/app/lib/db";
import {
  canUserAccessJobOpening,
  verifyAdminRequest,
} from "@/app/lib/recruitmentAuth";
import { ensureEssayReviewColumns } from "@/app/lib/essayReviewDb";

export async function POST(req: NextRequest) {
  const client = await pool.connect();

  try {
    const body = await req.json();
    const { applicant, documents, otherDocuments, jobSlug, assessmentAnswers, isEditMode, sumberInfoLoker } = body;
    const cleanSumberInfo = typeof sumberInfoLoker === "string" ? sumberInfoLoker.trim() || null : null;

    // jobSlug di sini diasumsikan sebagai UUID dari job_openings.id
    if (!jobSlug)
      return NextResponse.json(
        { message: "ID Lowongan tidak ditemukan." },
        { status: 400 },
      );

    await client.query("BEGIN");

    // 0. Cek kategori lowongan (Medis / Non-Medis) untuk validasi wajib No. STR
    const openingCatRes = await client.query(
      `SELECT COALESCE(j.jenis_job::text, '') AS category
       FROM job_openings jo
       LEFT JOIN job j ON jo.job_id = j.id
       WHERE jo.id = $1
       LIMIT 1`,
      [jobSlug]
    );
    const isMedisOpening =
      String(openingCatRes.rows[0]?.category || "").trim().toLowerCase() === "medis";
    const cleanNoStr = typeof applicant?.noStr === "string" ? applicant.noStr.trim() || null : null;

    if (isMedisOpening && !cleanNoStr) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: "No. STR wajib diisi untuk posisi Tenaga Kesehatan." },
        { status: 400 }
      );
    }

    // 1. Check if candidate already exists by email or NIK (with row lock to prevent concurrent race condition)
    const cleanNik = String(applicant.ktp || "").replace(/\s+/g, "").trim();
    const existingCandidateRes = await client.query(
      `SELECT id FROM candidates
       WHERE LOWER(email) = LOWER($1)
          OR ($2 <> '' AND REGEXP_REPLACE(TRIM(COALESCE(no_ktp, '')), '\\s+', '', 'g') = $2)
       LIMIT 1
       FOR UPDATE`,
      [applicant.email, cleanNik]
    );

    let candidateId;

    if (existingCandidateRes.rows.length > 0) {
      // Update existing candidate
      candidateId = existingCandidateRes.rows[0].id;
      await client.query(
        `UPDATE candidates SET 
          nama = $1, tempat_lahir = $2, tanggal_lahir = $3, no_ktp = $4, 
          suku_bangsa = $5, agama = $6, status_pernikahan = $7, 
          no_whatsapp = $8, alamat = $9,
          sumber_info_loker = COALESCE($11, sumber_info_loker),
          no_str = CASE WHEN $12::boolean THEN $13 ELSE no_str END,
          updated_at = NOW()
         WHERE id = $10`,
        [
          applicant.fullName, applicant.birthPlace, applicant.birthDate,
          applicant.ktp, applicant.ethnicity, applicant.religion,
          applicant.maritalStatus, applicant.whatsapp, applicant.address,
          candidateId, cleanSumberInfo, isMedisOpening, cleanNoStr
        ]
      );

      // Delete old relations to replace with new ones
      await client.query(`DELETE FROM candidate_spouse WHERE candidate_id = $1`, [candidateId]);
      await client.query(`DELETE FROM candidate_parents WHERE candidate_id = $1`, [candidateId]);
      await client.query(`DELETE FROM candidate_siblings WHERE candidate_id = $1`, [candidateId]);
      await client.query(`DELETE FROM candidate_education_formal WHERE candidate_id = $1`, [candidateId]);
      await client.query(`DELETE FROM candidate_education_nonformal WHERE candidate_id = $1`, [candidateId]);
      await client.query(`DELETE FROM candidate_work_experience WHERE candidate_id = $1`, [candidateId]);
      // We do NOT delete candidate_documents here, we will update it below
      await client.query(`DELETE FROM candidate_other_documents WHERE candidate_id = $1`, [candidateId]);
    } else {
      // Insert new candidate
      const candidateRes = await client.query(
        `INSERT INTO candidates (
          nama, tempat_lahir, tanggal_lahir, no_ktp, suku_bangsa, agama, 
          status_pernikahan, email, no_whatsapp, alamat, source, sumber_info_loker, no_str
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'RECRUITMENT', $11, $12) RETURNING id`,
        [
          applicant.fullName, applicant.birthPlace, applicant.birthDate, applicant.ktp,
          applicant.ethnicity, applicant.religion, applicant.maritalStatus,
          applicant.email, applicant.whatsapp, applicant.address, cleanSumberInfo,
          isMedisOpening ? cleanNoStr : null,
        ],
      );
      candidateId = candidateRes.rows[0].id;
    }

    // 2. Insert SPOUSE (Jika ada)
    if (applicant.maritalStatus === "Kawin") {
      await client.query(
        `INSERT INTO candidate_spouse (candidate_id, nama, tempat_lahir, tanggal_lahir, no_hp) VALUES ($1, $2, $3, $4, $5)`,
        [
          candidateId,
          applicant.spouseName,
          applicant.spouseBirthPlace,
          applicant.spouseBirthDate,
          applicant.spousePhone,
        ],
      );
    }

    // 3. Insert PARENTS
    await client.query(
      `INSERT INTO candidate_parents (candidate_id, nama_ayah, pekerjaan_ayah, nohp_ayah, nama_ibu, pekerjaan_ibu, nohp_ibu) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        candidateId,
        applicant.fatherName,
        applicant.fatherJob,
        applicant.fatherPhone,
        applicant.motherName,
        applicant.motherJob,
        applicant.motherPhone,
      ],
    );

    // 4. Insert SIBLINGS
    if (applicant.siblings?.length > 0) {
      for (const s of applicant.siblings) {
        await client.query(
          `INSERT INTO candidate_siblings (candidate_id, nama, gender, umur, hubungan, pekerjaan) VALUES ($1, $2, $3, $4, $5, $6)`,
          [candidateId, s.name, s.gender, parseInt(s.age) || 0, s.relation, s.job],
        );
      }
    }

    // 5. Insert EDUCATION FORMAL
    if (applicant.education.formal?.length > 0) {
      for (const edu of applicant.education.formal) {
        await client.query(
          `INSERT INTO candidate_education_formal (candidate_id, tingkat, nama_sekolah, tahun_masuk, tahun_lulus, nomor_ijazah, ipk, jurusan) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            candidateId,
            edu.level || null,
            edu.school,
            parseInt(edu.yearFrom) || null,
            parseInt(edu.yearTo) || null,
            edu.certificateNo,
            edu.ipk || null,
            edu.major || null,
          ],
        );
      }
    }

    // 6. Insert EDUCATION NON-FORMAL
    if (applicant.education.nonFormal?.length > 0) {
      for (const edu of applicant.education.nonFormal) {
        await client.query(
          `INSERT INTO candidate_education_nonformal (candidate_id, nama_lembaga, tahun_masuk, tahun_selesai, nomor_sertifikat, jenis_kursus) VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            candidateId,
            edu.school,
            parseInt(edu.yearFrom) || null,
            parseInt(edu.yearTo) || null,
            edu.certificateNo,
            edu.course || null,
          ],
        );
      }
    }

    // 7. Insert WORK EXPERIENCE
    if (applicant.experience?.length > 0) {
      for (const exp of applicant.experience) {
        await client.query(
          `INSERT INTO candidate_work_experience (candidate_id, nama_instansi, jabatan_terakhir, lokasi, lama_kerja, tahun_mulai, tahun_selesai, alasan_berhenti) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            candidateId,
            exp.company,
            exp.position,
            exp.place,
            exp.duration,
            parseInt(exp.fromYear) || null,
            parseInt(exp.toYear) || null,
            exp.reasonLeave,
          ],
        );
      }
    }

    // 8. Insert/Update MAIN DOCUMENTS
    await client.query(`
      ALTER TABLE candidate_documents
      ADD COLUMN IF NOT EXISTS surat_lamaran_url TEXT
    `);

    const docMap: any = {};
    if (Array.isArray(documents)) {
      documents.forEach((doc: any) => {
        docMap[doc.type] = doc.url || "";
      });
    }

    // Check if documents already exist for candidate
    const existingDocs = await client.query(`SELECT id FROM candidate_documents WHERE candidate_id = $1`, [candidateId]);
    if (existingDocs.rows.length > 0) {
      await client.query(
        `UPDATE candidate_documents SET 
                surat_lamaran_url = COALESCE(NULLIF($2, ''), surat_lamaran_url),
                cv_url = COALESCE(NULLIF($3, ''), cv_url),
                pas_foto_url = COALESCE(NULLIF($4, ''), pas_foto_url),
                scan_ktp_url = COALESCE(NULLIF($5, ''), scan_ktp_url),
                ijazah_url = COALESCE(NULLIF($6, ''), ijazah_url),
                transkrip_url = COALESCE(NULLIF($7, ''), transkrip_url),
                kartu_keluarga_url = COALESCE(NULLIF($8, ''), kartu_keluarga_url),
                str_url = COALESCE(NULLIF($9, ''), str_url),
                paklaring_url = COALESCE(NULLIF($10, ''), paklaring_url),
                btcls_url = COALESCE(NULLIF($11, ''), btcls_url),
                hiperkes_url = COALESCE(NULLIF($12, ''), hiperkes_url),
                acls_url = COALESCE(NULLIF($13, ''), acls_url),
                atls_url = COALESCE(NULLIF($14, ''), atls_url)
             WHERE candidate_id = $1`,
        [
          candidateId, docMap.surat_lamaran || "", docMap.cv || "", docMap.photo || "", docMap.ktp || "",
          docMap.ijazah || "", docMap.transkrip || "", docMap.kk || "",
          docMap.str || "", docMap.paklaring || "",
          docMap.btcls || "", docMap.hiperkes || "", docMap.acls || "", docMap.atls || ""
        ]
      );
    } else {
      await client.query(
        `INSERT INTO candidate_documents (
            candidate_id, surat_lamaran_url, cv_url, pas_foto_url, scan_ktp_url, ijazah_url, transkrip_url, kartu_keluarga_url, str_url, paklaring_url,
            btcls_url, hiperkes_url, acls_url, atls_url
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [
          candidateId, docMap.surat_lamaran || null, docMap.cv || null, docMap.photo || null, docMap.ktp || null,
          docMap.ijazah || null, docMap.transkrip || null, docMap.kk || null,
          docMap.str || null, docMap.paklaring || null,
          docMap.btcls || null, docMap.hiperkes || null, docMap.acls || null, docMap.atls || null,
        ],
      );
    }

    // 9. Insert ADDITIONAL DOCUMENTS
    if (Array.isArray(otherDocuments) && otherDocuments.length > 0) {
      for (const doc of otherDocuments) {
        await client.query(
          `INSERT INTO candidate_other_documents (candidate_id, nama_dokumen, file_url) VALUES ($1, $2, $3)`,
          [candidateId, doc.name, doc.url],
        );
      }
    }

    // 10. Cek apakah pelamar sudah pernah melamar di lowongan ini
    const existingAppRes = await client.query(
      `SELECT id FROM application_status WHERE candidate_id = $1 AND job_opening_id = $2 LIMIT 1`,
      [candidateId, jobSlug]
    );

    if (existingAppRes.rows.length > 0 && !isEditMode) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        {
          message:
            "NIK atau email Anda sudah terdaftar pada lowongan ini. Setiap pelamar hanya dapat melamar 1 kali. Gunakan fitur 'Gunakan / Edit Data Lama' jika ingin mengubah data lamaran Anda.",
        },
        { status: 409 }
      );
    }

    let applicationStatusId: string;
    if (existingAppRes.rows.length > 0) {
      applicationStatusId = existingAppRes.rows[0].id;
      if (cleanSumberInfo) {
        await client.query(
          `UPDATE application_status SET sumber_info_loker = $1, updated_at = NOW() WHERE id = $2`,
          [cleanSumberInfo, applicationStatusId]
        );
      }
    } else {
      const appStatusRes = await client.query(
        `INSERT INTO application_status (candidate_id, job_opening_id, status, sumber_info_loker)
         VALUES ($1, $2, 'submitted', $3) RETURNING id`,
        [candidateId, jobSlug, cleanSumberInfo],
      );
      applicationStatusId = appStatusRes.rows[0].id;
    }

    // 11. Proses Kalkulasi Fuzzy Logic & Simpan Assessment
    const assessmentsRes = await client.query(
      `SELECT ja.id, ja.type, ja.fuzzy_config, ja.weight 
         FROM job_assessments ja
         JOIN job_opening_assessments joa ON ja.id = joa.job_assessment_id
         WHERE joa.job_opening_id = $1 AND joa.is_active = true`,
      [jobSlug]
    );

    if (assessmentsRes.rows.length > 0) {
      let totalScore = 0;
      let totalWeight = 0;

      for (const assessment of assessmentsRes.rows) {
        let answer = assessmentAnswers ? assessmentAnswers[assessment.id] : undefined;
        let fuzzyScore = 0.0;
        const weight = parseFloat(assessment.weight) || 1.0;
        const config = assessment.fuzzy_config || {};

        if (answer !== undefined && answer !== "") {
          if (assessment.type === 'NUMBER') {
            const val = parseFloat(answer);
            if (val >= config.ideal_min && val <= config.ideal_max) {
              fuzzyScore = 100.0;
            } else if (val >= config.tolerance_min && val < config.ideal_min) {
              const range = config.ideal_min - config.tolerance_min;
              fuzzyScore = range > 0 ? ((val - config.tolerance_min) / range) * 100 : 0;
            } else if (val > config.ideal_max && val <= config.tolerance_max) {
              const range = config.tolerance_max - config.ideal_max;
              fuzzyScore = range > 0 ? ((config.tolerance_max - val) / range) * 100 : 0;
            } else {
              fuzzyScore = 0.0;
            }
          } else if (assessment.type === 'SCALE') {
            const val = parseFloat(answer);
            if (val >= config.target_score) {
              fuzzyScore = 100.0;
            } else if (val <= config.min_score) {
              fuzzyScore = 0.0;
            } else {
              const range = config.target_score - config.min_score;
              fuzzyScore = range > 0 ? ((val - config.min_score) / range) * 100 : 0;
            }
          } else if (assessment.type === 'CHOICE') {
            fuzzyScore = parseFloat(config[answer]) || 0.0;
          }
        } else if (assessment.type === 'SYSTEM_EDUCATION') {
          // Calculate based on applicant's formal education
          const formalEdus = applicant.education?.formal || [];
          let bestScore = 0.0;

          for (const edu of formalEdus) {
            const level = edu.level || "";
            const major = (edu.major || "").toLowerCase();
            const ipk = parseFloat(edu.ipk) || 0;

            // Check if major contains any of the keywords
            const keywordsStr = config.keywords || "";
            const relevantMajors = keywordsStr.split(",").map((k: string) => k.trim().toLowerCase()).filter((k: string) => k.length > 0);

            let isRelevantMajor = true;
            if (relevantMajors.length > 0 && major) {
              isRelevantMajor = relevantMajors.some((m: string) => major.includes(m));
            }

            // If major doesn't match, they get 0 for this degree
            if (!isRelevantMajor) continue;

            // Get base score for their degree level
            let eduScore = parseFloat(config[level]) || 0.0;

            // Optional: Bonus score for IPK if min_ipk and ideal_ipk exist in config (future proofing)
            if (config.min_ipk !== undefined && config.ideal_ipk !== undefined) {
              const minIpk = parseFloat(config.min_ipk);
              const idealIpk = parseFloat(config.ideal_ipk);
              if (ipk >= idealIpk) {
                eduScore = Math.min(100, eduScore + 20); // Bonus 20 points
              } else if (ipk > minIpk) {
                const range = idealIpk - minIpk;
                eduScore += range > 0 ? ((ipk - minIpk) / range) * 20 : 0;
                eduScore = Math.min(100, eduScore);
              } else {
                eduScore = Math.max(0, eduScore - 20); // Penalty
              }
            }

            if (eduScore > bestScore) {
              bestScore = eduScore;
            }
          }
          fuzzyScore = bestScore;
          answer = "System Calculated"; // so it saves correctly
        }

        // Batasi skor maksimal 100 dan minimal 0
        fuzzyScore = Math.max(0, Math.min(100, fuzzyScore));

        totalScore += fuzzyScore * weight;
        totalWeight += weight;

        // Simpan ke applicant_assessments
        await client.query(
          `INSERT INTO applicant_assessments (application_status_id, assessment_id, answer_value, fuzzy_score) 
                 VALUES ($1, $2, $3, $4)`,
          [applicationStatusId, assessment.id, String(answer || ""), fuzzyScore]
        );
      }

      // 12. TSUKAMOTO FUZZY LOGIC ENGINE
      // Hitung total pengalaman dalam tahun
      let totalExperienceYears = 0;
      if (applicant.experience?.length > 0) {
        for (const exp of applicant.experience) {
          const fromYear = parseInt(exp.fromYear) || 0;
          const toYear = parseInt(exp.toYear) || new Date().getFullYear();
          if (fromYear > 0 && toYear >= fromYear) {
            totalExperienceYears += (toYear - fromYear);
          }
        }
      }

      // Base score dari rata-rata assessment (Bisa dianggap sebagai skor Pendidikan/Skill)
      const baseScore = totalWeight > 0 ? (totalScore / totalWeight) : 0.0;

      // Fuzzifikasi Input 1: Pendidikan / Skill (x)
      const x = baseScore;
      const edu_rendah = x <= 40 ? 1 : (x >= 80 ? 0 : (80 - x) / 40);
      const edu_sedang = (x <= 40 || x >= 80) ? 0 : (x <= 60 ? (x - 40) / 20 : (80 - x) / 20);
      const edu_tinggi = x <= 60 ? 0 : (x >= 100 ? 1 : (x - 60) / 40);

      // Fuzzifikasi Input 2: Pengalaman (y) dalam tahun
      const y = totalExperienceYears;
      const exp_kurang = y <= 1 ? 1 : (y >= 4 ? 0 : (4 - y) / 3);
      const exp_sedang = (y <= 2 || y >= 6) ? 0 : (y <= 4 ? (y - 2) / 2 : (6 - y) / 2);
      const exp_lama = y <= 4 ? 0 : (y >= 8 ? 1 : (y - 4) / 4);

      // Inferensi (Rule Base Tsukamoto) & Penentuan z tiap rule
      // DITERIMA (Naik 50 - 100) -> z = 50 + (50 * a)
      // DITOLAK (Turun 80 - 40) -> z = 80 - (40 * a)
      const rules = [
        // R1: TINGGI & LAMA -> DITERIMA
        { a: Math.min(edu_tinggi, exp_lama), getZ: (a: number) => 50 + 50 * a },
        // R2: TINGGI & SEDANG -> DITERIMA
        { a: Math.min(edu_tinggi, exp_sedang), getZ: (a: number) => 50 + 50 * a },
        // R3: TINGGI & KURANG -> DITERIMA
        { a: Math.min(edu_tinggi, exp_kurang), getZ: (a: number) => 50 + 50 * a },
        // R4: SEDANG & LAMA -> DITERIMA
        { a: Math.min(edu_sedang, exp_lama), getZ: (a: number) => 50 + 50 * a },
        // R5: SEDANG & SEDANG -> DITERIMA
        { a: Math.min(edu_sedang, exp_sedang), getZ: (a: number) => 50 + 50 * a },
        // R6: SEDANG & KURANG -> DITOLAK
        { a: Math.min(edu_sedang, exp_kurang), getZ: (a: number) => 80 - 40 * a },
        // R7: RENDAH & LAMA -> DITERIMA
        { a: Math.min(edu_rendah, exp_lama), getZ: (a: number) => 50 + 50 * a },
        // R8: RENDAH & SEDANG -> DITOLAK
        { a: Math.min(edu_rendah, exp_sedang), getZ: (a: number) => 80 - 40 * a },
        // R9: RENDAH & KURANG -> DITOLAK
        { a: Math.min(edu_rendah, exp_kurang), getZ: (a: number) => 80 - 40 * a },
      ];

      // Defuzzifikasi (Weighted Average)
      let sumA = 0;
      let sumAZ = 0;
      for (const r of rules) {
        if (r.a > 0) {
          sumA += r.a;
          sumAZ += r.a * r.getZ(r.a);
        }
      }

      let suitabilityMatch = sumA > 0 ? (sumAZ / sumA) : 0.0;
      suitabilityMatch = Math.max(0, Math.min(100, suitabilityMatch)); // Batasi 0-100

      // Update total suitability_match menggunakan skor Tsukamoto
      await client.query(
        `UPDATE application_status SET suitability_match = $1 WHERE id = $2`,
        [suitabilityMatch, applicationStatusId]
      );
    }

    await client.query("COMMIT");
    return NextResponse.json({
      success: true,
      message: "Lamaran berhasil dikirim",
      candidateId,
    });
  } catch (error: any) {
    await client.query("ROLLBACK");
    console.error("API Error Detail:", error.message);
    let errorMessage = "Gagal menyimpan data lamaran.";
    let detailError = error.message;

    if (detailError && detailError.includes("invalid input syntax for type date")) {
      errorMessage = "Terdapat format tanggal yang kosong atau tidak valid (misalnya pada Tanggal Lahir Pasangan). Mohon pastikan semua tanggal terisi dengan benar jika Anda memilih status Menikah.";
      detailError = "Format tanggal tidak valid.";
    }

    return NextResponse.json(
      { message: errorMessage, error: detailError },
      { status: 500 },
    );
  } finally {
    client.release();
  }
}

export async function GET(req: NextRequest) {
  try {
    await ensureEssayReviewColumns();
    const { searchParams } = new URL(req.url);
    const jobOpeningId = searchParams.get("job_opening_id");
    const isAdminScope = searchParams.get("scope") === "admin";

    if (isAdminScope) {
      const user = await verifyAdminRequest(req);
      if (!user) {
        return NextResponse.json({ message: "Sesi admin tidak valid." }, { status: 401 });
      }
      if (jobOpeningId) {
        const allowed = await canUserAccessJobOpening({ user, jobOpeningId });
        if (!allowed) {
          return NextResponse.json(
            { message: "Anda tidak memiliki akses melihat pelamar pada lowongan ini." },
            { status: 403 }
          );
        }
      } else if (!user.isHcLowonganManager) {
        return NextResponse.json(
          { message: "Parameter job_opening_id diperlukan." },
          { status: 400 }
        );
      }
    }

    const params: string[] = [];
    const whereClause = jobOpeningId
      ? (() => {
          params.push(jobOpeningId);
          return `WHERE as_stat.job_opening_id = $1`;
        })()
      : "";

    const result = await pool.query(
      `SELECT 
        c.id, 
        c.nama, 
        c.email, 
        c.no_whatsapp, 
        c.created_at, 
        as_stat.status, 
        as_stat.alasan_tidak_melanjutkan,
        as_stat.kritik_saran_tidak_melanjutkan,
        as_stat.declined_at,
        as_stat.suitability_match,
        as_stat.id as application_status_id,
        COALESCE(as_stat.sumber_info_loker, c.sumber_info_loker) as sumber_info_loker,
        jo.title as job_title, 
        jo.id as job_opening_id,
        ca.id as assessment_id,
        ca.status as assessment_session_status,
        ca.valid_from as assessment_valid_from,
        ca.expires_at as assessment_expires_at,
        ${isAdminScope ? "ca.token as assessment_token, ca.access_code as assessment_access_code," : ""}
        pgtr.score as pg_score,
        pgtr.correct_count as pg_correct_count,
        pgtr.total_questions as pg_total_questions,
        (etr.id IS NOT NULL) as essay_submitted,
        etr.review_decision as essay_review_decision,
        etr.reviewed_by_name as essay_reviewed_by_name,
        etr.koor_score as essay_koor_score,
        etr.koor_decision as essay_koor_decision,
        etr.koor_reviewed_by_name as essay_koor_reviewed_by_name,
        etr.koor_reviewed_at as essay_koor_reviewed_at,
        etr.spv_score as essay_spv_score,
        etr.spv_decision as essay_spv_decision,
        etr.spv_reviewed_by_name as essay_spv_reviewed_by_name,
        etr.spv_reviewed_at as essay_spv_reviewed_at,
        EXISTS (
          SELECT 1
          FROM public.job_opening_essay_bundles joeb
          INNER JOIN public.job_essay_bundles jeb ON joeb.bundle_id = jeb.id
          INNER JOIN public.job_essay_questions jeq ON jeq.bundle_id = jeb.id
          WHERE joeb.job_opening_id = jo.id AND jeb.is_active = true
        ) as essay_required
      FROM candidates c
      JOIN application_status as_stat ON c.id = as_stat.candidate_id
      LEFT JOIN job_openings jo ON as_stat.job_opening_id = jo.id
      LEFT JOIN LATERAL (
        SELECT id, status, token, access_code, valid_from, expires_at
        FROM public.candidate_assessments
        WHERE candidate_id = c.id AND job_opening_id = as_stat.job_opening_id
        ORDER BY created_at DESC
        LIMIT 1
      ) ca ON true
      LEFT JOIN public.essay_test_results etr ON etr.assessment_id = ca.id
      LEFT JOIN public.pg_test_results pgtr ON pgtr.assessment_id = ca.id
      ${whereClause}
      ORDER BY c.created_at DESC`,
      params
    );
    return NextResponse.json(result.rows);
  } catch (error: any) {
    return NextResponse.json(
      { message: "Gagal mengambil data pelamar.", error: error.message },
      { status: 500 },
    );
  }
}
